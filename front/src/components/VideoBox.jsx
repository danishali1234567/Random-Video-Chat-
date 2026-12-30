
import { useEffect, useRef } from "react";
import { VideoOff } from "lucide-react";

function VideoBox({
  stream,
  label,
  muted = false,
  cameraOff = false
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream]);

  return (
    <div className="video-box">

      {stream && !cameraOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
        />
      ) : (
        <div className="video-placeholder">
          <div className="video-avatar">
            <VideoOff size={35} />
          </div>

          <p>
            {cameraOff ? "Camera is off" : "Waiting for video..."}
          </p>
        </div>
      )}

      <span className="video-name">{label}</span>

    </div>
  );
}

export default VideoBox;
