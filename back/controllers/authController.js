
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  age: user.age,
  gender: user.gender,
  country: user.country,
  preferredGender: user.preferredGender,
  preferredCountry: user.preferredCountry,
  role: user.role,
  isBanned: user.isBanned
});

// REGISTER
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      age,
      gender,
      country
    } = req.body;

    if (!name || !email || !password || !age || !gender || !country) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (Number(age) < 18) {
      return res.status(400).json({
        message: "You must be at least 18 years old"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      age: Number(age),
      gender,
      country
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: safeUser(user)
    });
  } catch (error) {
    console.error("Register Error:", error);

    return res.status(500).json({
      message: "Registration failed"
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.isBanned) {
      return res.status(403).json({
        message: "Your account has been banned"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = generateToken(user._id);

    return res.json({
      message: "Login successful",
      token,
      user: safeUser(user)
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      message: "Login failed"
    });
  }
};

// GET PROFILE
export const getProfile = async (req, res) => {
  return res.json({
    user: safeUser(req.user)
  });
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      country,
      preferredGender,
      preferredCountry
    } = req.body;

    if (age !== undefined && Number(age) < 18) {
      return res.status(400).json({
        message: "Age must be at least 18"
      });
    }

    if (
      preferredGender &&
      !["any", "male", "female", "other"].includes(preferredGender)
    ) {
      return res.status(400).json({
        message: "Invalid gender preference"
      });
    }

    const user = await User.findById(req.user._id);

    if (name !== undefined) user.name = name;
    if (age !== undefined) user.age = Number(age);
    if (gender !== undefined) user.gender = gender;
    if (country !== undefined) user.country = country;
    if (preferredGender !== undefined) {
      user.preferredGender = preferredGender;
    }
    if (preferredCountry !== undefined) {
      user.preferredCountry = preferredCountry;
    }

    await user.save();

    return res.json({
      message: "Profile updated successfully",
      user: safeUser(user)
    });
  } catch (error) {
    console.error("Profile Update Error:", error);

    return res.status(500).json({
      message: "Profile update failed"
    });
  }
};
