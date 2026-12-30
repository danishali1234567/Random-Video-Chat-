
import { useEffect, useRef, useState } from "react";

import { io } from "socket.io-client";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  SkipForward,
  Send,
  Flag,
  Ban,
  MessageCircle
} from "lucide-react";

import { API_URL } from "../context/AuthContext";
import VideoBox from "../components/VideoBox";

const ICE_SERVERS = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302"
    }
  ]
};

function Chat() {

  const socketRef = useRef(null);
  const peerRef = useRef(null);

  const localStreamRef = useRef(null);
  const partnerRef = useRef(null);

  const pendingCandidates = useRef([]);
  const messagesEndRef = useRef(null);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const [started, setStarted] = useState(false);
  const [connected, setConnected] = useState(false);

  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);

  const [status, setStatus] = useState("Ready to connect");

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const [chatOpen, setChatOpen] = useState(true);
  const [busy, setBusy] = useState(false);

  // Create WebRTC peer
  const cleanupPeer = () => {

    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.onconnectionstatechange = null;

      peerRef.current.close();
      peerRef.current = null;
    }

    partnerRef.current = null;

    pendingCandidates.current = [];

    setRemoteStream(null);
    setConnected(false);
  };

  const createPeer = (partnerId) => {

    cleanupPeer();

    const peer = new RTCPeerConnection(ICE_SERVERS);

    peerRef.current = peer;
    partnerRef.current = partnerId;

    localStreamRef.current?.getTracks().forEach(track => {
      peer.addTrack(track, localStreamRef.current);
    });

    peer.ontrack = (event) => {
      if (event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }
    };

    peer.onicecandidate = (event) => {

      if (event.candidate) {

        socketRef.current?.emit("signal", {
          target: partnerId,
          data: {
            type: "candidate",
            candidate: event.candidate
          }
        });

      }
    };

    peer.onconnectionstatechange = () => {

      if (peer.connectionState === "connected") {
        setConnected(true);
        setStatus("Connected with stranger");
      }

      if (peer.connectionState === "failed") {
        setConnected(false);
        setStatus("Connection failed. Try Next.");
      }

    };

    return peer;
  };

  // Add queued ICE candidates
  const flushCandidates = async (peer) => {

    const candidates = [...pendingCandidates.current];

    pendingCandidates.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(candidate);
      } catch (error) {
        console.error("ICE candidate error:", error);
      }
    }

  };

  // WebRTC signaling
  const handleSignal = async ({ sender, data }) => {

    try {

      let peer = peerRef.current;

      if (!peer || partnerRef.current !== sender) {

        if (data.type !== "offer") return;

        peer = createPeer(sender);

      }

      if (data.type === "offer") {

        await peer.setRemoteDescription(data.offer);

        await flushCandidates(peer);

        const answer = await peer.createAnswer();

        await peer.setLocalDescription(answer);

        socketRef.current.emit("signal", {
          target: sender,
          data: {
            type: "answer",
            answer
          }
        });

      }

      if (data.type === "answer") {

        await peer.setRemoteDescription(data.answer);

        await flushCandidates(peer);

      }

      if (data.type === "candidate") {

        if (peer.remoteDescription) {

          await peer.addIceCandidate(data.candidate);

        } else {

          pendingCandidates.current.push(data.candidate);

        }

      }

    } catch (error) {

      console.error("WebRTC signal error:", error);

    }

  };

  // Start camera and connect
  const startChat = async () => {

    try {

      setStatus("Starting camera...");
      setBusy(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      localStreamRef.current = stream;

      setLocalStream(stream);
      setStarted(true);

      setMessages([]);

      const socket = socketRef.current;

      if (!socket.connected) {

        socket.once("connect", () => {

          setStatus("Finding random stranger...");
          socket.emit("find-partner");

        });

        socket.connect();

      } else {

        socket.emit("find-partner");

      }

    } catch (error) {

      console.error(error);

      setStatus(
        "Please allow camera and microphone access."
      );

      setStarted(false);

    } finally {

      setBusy(false);

    }

  };

  // Next stranger
  const nextUser = () => {

    cleanupPeer();

    setMessages([]);

    setStatus("Finding next stranger...");

    socketRef.current?.emit("next");

  };

  // End call
  const endChat = () => {

    socketRef.current?.emit("leave-chat");

    cleanupPeer();

    localStreamRef.current?.getTracks().forEach(track => {
      track.stop();
    });

    localStreamRef.current = null;

    setLocalStream(null);

    setStarted(false);

    setMic(true);
    setCamera(true);

    setMessages([]);

    setStatus("Call ended");

  };

  // Mic
  const toggleMic = () => {

    const next = !mic;

    localStreamRef.current?.getAudioTracks().forEach(track => {
      track.enabled = next;
    });

    setMic(next);

  };

  // Camera
  const toggleCamera = () => {

    const next = !camera;

    localStreamRef.current?.getVideoTracks().forEach(track => {
      track.enabled = next;
    });

    setCamera(next);

  };

  // Send message
  const sendMessage = (e) => {

    e.preventDefault();

    const cleanMessage = message.trim();

    if (!cleanMessage || !connected) return;

    socketRef.current?.emit("send-message", {
      message: cleanMessage
    });

    setMessages(prev => [
      ...prev,
      {
        sender: "You",
        message: cleanMessage,
        own: true
      }
    ]);

    setMessage("");

  };

  // Report stranger
  const reportUser = () => {

    if (!connected) return;

    const reason = window.prompt(
      "Enter reason for reporting this user:"
    );

    if (!reason?.trim()) return;

    socketRef.current.emit(
      "report-user",
      { reason: reason.trim() },
      (result) => {

        if (result?.success) {

          cleanupPeer();
          setMessages([]);
          setStatus("Report submitted successfully");

        } else {

          window.alert(result?.message || "Report failed");

        }

      }
    );

  };

  // Block stranger
  const blockUser = () => {

    if (!connected) return;

    if (!window.confirm("Are you sure you want to block this user?")) {
      return;
    }

    socketRef.current.emit("block-user", (result) => {

      if (result?.success) {

        cleanupPeer();
        setMessages([]);
        setStatus("User blocked successfully");

      } else {

        window.alert(result?.message || "Block failed");

      }

    });

  };

  // Socket listeners
  useEffect(() => {

    const socket = io(API_URL, {
      autoConnect: false,
      auth: {
        token: localStorage.getItem("token")
      }
    });

    socketRef.current = socket;

    const onWaiting = () => {
      setConnected(false);
      setStatus("Waiting for a stranger...");
    };

    const onMatched = async ({ partnerId, initiator }) => {

      setStatus("Match found! Connecting...");

      setMessages([]);

      const peer = createPeer(partnerId);

      if (initiator) {

        try {

          const offer = await peer.createOffer();

          await peer.setLocalDescription(offer);

          socket.emit("signal", {
            target: partnerId,
            data: {
              type: "offer",
              offer
            }
          });

        } catch (error) {

          console.error("Offer error:", error);

        }

      }

    };

    const onPartnerLeft = () => {

      cleanupPeer();

      setMessages([]);

      setStatus("Stranger disconnected. Press Next to continue.");

    };

    const onReceiveMessage = (data) => {

      setMessages(prev => [
        ...prev,
        {
          sender: data.sender,
          message: data.message,
          own: false
        }
      ]);

    };

    socket.on("waiting", onWaiting);
    socket.on("matched", onMatched);
    socket.on("signal", handleSignal);
    socket.on("partner-left", onPartnerLeft);
    socket.on("receive-message", onReceiveMessage);

    return () => {

      socket.off("waiting", onWaiting);
      socket.off("matched", onMatched);
      socket.off("signal", handleSignal);
      socket.off("partner-left", onPartnerLeft);
      socket.off("receive-message", onReceiveMessage);

      socket.disconnect();

      cleanupPeer();

      localStreamRef.current?.getTracks().forEach(track => {
        track.stop();
      });

      socketRef.current = null;

    };

  }, []);

  // Auto-scroll messages
  useEffect(() => {

    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });

  }, [messages]);

  return (

    <div className="chat-page">

      <div className="chat-topbar">

        <div>
          <h2>Random Video Chat</h2>

          <p>
            <span className={`status-dot ${connected ? "active" : ""}`}></span>
            {status}
          </p>
        </div>

        <button
          className="chat-start-btn"
          onClick={startChat}
          disabled={started || busy}
        >
          <Video size={18} />
          {started ? "Chat Started" : busy ? "Starting..." : "Start Chat"}
        </button>

      </div>

      <div className="chat-layout">

        <div className="video-area">

          <div className="video-grid">

            <VideoBox
              stream={localStream}
              label="You"
              muted={true}
              cameraOff={!camera}
            />

            <VideoBox
              stream={remoteStream}
              label="Stranger"
            />

          </div>

          <div className="video-controls">

            <button
              className={`circle-control ${!mic ? "disabled-control" : ""}`}
              onClick={toggleMic}
              disabled={!started}
              title="Microphone"
            >
              {mic ? <Mic /> : <MicOff />}
            </button>

            <button
              className={`circle-control ${!camera ? "disabled-control" : ""}`}
              onClick={toggleCamera}
              disabled={!started}
              title="Camera"
            >
              {camera ? <Video /> : <VideoOff />}
            </button>

            <button
              className="circle-control next-control"
              onClick={nextUser}
              disabled={!started}
              title="Next stranger"
            >
              <SkipForward />
            </button>

            <button
              className="circle-control end-control"
              onClick={endChat}
              disabled={!started}
              title="End call"
            >
              <PhoneOff />
            </button>

          </div>

          <div className="safety-controls">

            <button onClick={blockUser} disabled={!connected}>
              <Ban size={17} /> Block User
            </button>

            <button onClick={reportUser} disabled={!connected}>
              <Flag size={17} /> Report User
            </button>

          </div>

        </div>

        <div className={`chat-sidebar ${chatOpen ? "" : "chat-hidden"}`}>

          <div className="sidebar-heading">

            <h3>
              <MessageCircle size={19} />
              Live Messages
            </h3>

            <button onClick={() => setChatOpen(!chatOpen)}>
              {chatOpen ? "Hide" : "Show"}
            </button>

          </div>

          {chatOpen && (
            <>
              <div className="messages-area">

                {messages.length === 0 && (
                  <div className="empty-messages">
                    <MessageCircle size={35} />
                    <p>Your conversation will appear here.</p>
                  </div>
                )}

                {messages.map((item, index) => (

                  <div
                    key={index}
                    className={`message-bubble ${item.own ? "own-message" : "other-message"}`}
                  >
                    <small>{item.sender}</small>
                    <p>{item.message}</p>
                  </div>

                ))}

                <div ref={messagesEndRef}></div>

              </div>

              <form className="message-form" onSubmit={sendMessage}>

                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={connected ? "Type a message..." : "Connect first..."}
                  maxLength={1000}
                  disabled={!connected}
                />

                <button
                  type="submit"
                  disabled={!connected || !message.trim()}
                >
                  <Send size={19} />
                </button>

              </form>
            </>
          )}

        </div>

      </div>

      <div className="chat-safety-note">
        Never share passwords, personal information or financial details
        with strangers. Report inappropriate behaviour.
      </div>

    </div>

  );

}

export default Chat;
