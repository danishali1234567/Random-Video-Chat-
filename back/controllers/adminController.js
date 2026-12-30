
import User from "../models/User.js";
import Report from "../models/Report.js";

// GET ALL USERS
export const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password -blockedUsers")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    console.error("Get Users Error:", error);

    res.status(500).json({
      message: "Unable to fetch users"
    });
  }
};

// BAN / UNBAN USER
export const toggleBanUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (user._id.equals(req.user._id)) {
      return res.status(400).json({
        message: "You cannot ban your own account"
      });
    }

    if (user.role === "admin") {
      return res.status(400).json({
        message: "Admin accounts cannot be banned here"
      });
    }

    // Toggle Ban Status
    user.isBanned = !user.isBanned;

    await user.save();

    // DISCONNECT BANNED USER FROM ACTIVE SOCKET
    if (user.isBanned) {
      const io = req.app.get("io");

      if (io) {
        for (const connectedSocket of io.sockets.sockets.values()) {
          if (
            connectedSocket.user?._id?.toString() ===
            user._id.toString()
          ) {
            connectedSocket.disconnect(true);
          }
        }
      }
    }

    return res.json({
      message: user.isBanned
        ? "User banned successfully"
        : "User unbanned successfully",

      user: {
        _id: user._id,
        name: user.name,
        isBanned: user.isBanned
      }
    });

  } catch (error) {
    console.error("Toggle Ban Error:", error);

    res.status(500).json({
      message: "Unable to update user status"
    });
  }
};

// GET ALL REPORTS
export const getReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "name email")
      .populate("reportedUser", "name email")
      .sort({ createdAt: -1 });

    res.json(reports);

  } catch (error) {
    console.error("Get Reports Error:", error);

    res.status(500).json({
      message: "Unable to fetch reports"
    });
  }
};

// UPDATE REPORT STATUS
export const updateReport = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "reviewed", "resolved"].includes(status)) {
      return res.status(400).json({
        message: "Invalid report status"
      });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    );

    if (!report) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    return res.json({
      message: "Report updated successfully",
      report
    });

  } catch (error) {
    console.error("Update Report Error:", error);

    res.status(500).json({
      message: "Unable to update report"
    });
  }
};
