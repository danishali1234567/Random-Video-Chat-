
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Report from "../models/Report.js";

const waitingUsers = new Map();
const partners = new Map();

const getUserId = (socket) => socket.user._id.toString();

const removeFromQueue = (socketId) => {
  waitingUsers.delete(socketId);
};

const isGenderCompatible = (preference, gender) => {
  return preference === "any" || preference === gender;
};

const isCompatible = (userA, userB) => {
  const aBlocksB = userA.blockedUsers.some(
    id => id.toString() === userB._id.toString()
  );

  const bBlocksA = userB.blockedUsers.some(
    id => id.toString() === userA._id.toString()
  );

  if (aBlocksB || bBlocksA) return false;

  const aGenderMatch = isGenderCompatible(
    userA.preferredGender,
    userB.gender
  );

  const bGenderMatch = isGenderCompatible(
    userB.preferredGender,
    userA.gender
  );

  const aCountryMatch =
    userA.preferredCountry === "any" ||
    userA.preferredCountry.toLowerCase() ===
      userB.country.toLowerCase();

  const bCountryMatch =
    userB.preferredCountry === "any" ||
    userB.preferredCountry.toLowerCase() ===
      userA.country.toLowerCase();

  return (
    aGenderMatch &&
    bGenderMatch &&
    aCountryMatch &&
    bCountryMatch
  );
};

const endPartner = (socket, notify = true) => {
  const partnerId = partners.get(socket.id);

  removeFromQueue(socket.id);

  if (!partnerId) return;

  partners.delete(socket.id);
  partners.delete(partnerId);

  const partnerSocket =
    socket.server.sockets.sockets.get(partnerId);

  if (notify && partnerSocket) {
    partnerSocket.emit("partner-left");
  }
};

const findPartner = (socket) => {
  removeFromQueue(socket.id);

  for (const [waitingId, waitingSocket] of waitingUsers.entries()) {
    if (!waitingSocket.connected) {
      waitingUsers.delete(waitingId);
      continue;
    }

    if (!isCompatible(socket.user, waitingSocket.user)) {
      continue;
    }

    waitingUsers.delete(waitingId);

    partners.set(socket.id, waitingId);
    partners.set(waitingId, socket.id);

    socket.emit("matched", {
      partnerId: getUserId(waitingSocket),
      initiator: true
    });

    waitingSocket.emit("matched", {
      partnerId: getUserId(socket),
      initiator: false
    });

    return;
  }

  waitingUsers.set(socket.id, socket);
  socket.emit("waiting");
};

export const registerChatSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id);

      if (!user || user.isBanned) {
        return next(new Error("User not allowed"));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Invalid authentication token"));
    }
  });

  io.on("connection", (socket) => {
    console.log("Chat connected:", socket.user.name);

    socket.on("find-partner", () => {
      findPartner(socket);
    });

    socket.on("next", () => {
      endPartner(socket);
      findPartner(socket);
    });

    socket.on("leave-chat", () => {
      endPartner(socket);
      socket.emit("chat-ended");
    });

    socket.on("signal", (payload) => {
      const partnerId = partners.get(socket.id);

      if (!partnerId || !payload?.data) return;

      io.to(partnerId).emit("signal", {
        sender: getUserId(socket),
        data: payload.data
      });
    });

    socket.on("send-message", (payload) => {
      const partnerId = partners.get(socket.id);

      const message =
        typeof payload === "string"
          ? payload.trim()
          : payload?.message?.trim();

      if (!partnerId || !message || message.length > 2000) return;

      io.to(partnerId).emit("receive-message", {
        sender: getUserId(socket),
        message,
        createdAt: new Date()
      });
    });

    socket.on("report-user", async (payload) => {
      try {
        const partnerId = partners.get(socket.id);

        if (!partnerId) return;

        const partnerSocket = io.sockets.sockets.get(partnerId);

        if (!partnerSocket) return;

        const reason =
          typeof payload === "string"
            ? payload.trim()
            : payload?.reason?.trim();

        if (!reason) return;

        await Report.create({
          reporter: socket.user._id,
          reportedUser: partnerSocket.user._id,
          reason
        });

        socket.emit("report-success", {
          message: "Report submitted successfully"
        });

        endPartner(socket);
      } catch (error) {
        console.error("Report Error:", error);
        socket.emit("chat-error", {
          message: "Unable to submit report"
        });
      }
    });

    socket.on("block-user", async () => {
      try {
        const partnerId = partners.get(socket.id);

        if (!partnerId) return;

        const partnerSocket = io.sockets.sockets.get(partnerId);

        if (!partnerSocket) return;

        await User.findByIdAndUpdate(socket.user._id, {
          $addToSet: {
            blockedUsers: partnerSocket.user._id
          }
        });

        socket.emit("block-success", {
          message: "User blocked successfully"
        });

        endPartner(socket);
      } catch (error) {
        console.error("Block Error:", error);
      }
    });

    socket.on("disconnect", () => {
      endPartner(socket);
      removeFromQueue(socket.id);
      console.log("Chat disconnected:", socket.user.name);
    });
  });
};
