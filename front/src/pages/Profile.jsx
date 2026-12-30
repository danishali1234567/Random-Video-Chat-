
import { useState } from "react";
import { api, useAuth } from "../context/AuthContext";
import { User, Save } from "lucide-react";

function Profile() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || "",
    age: user?.age || "",
    preferredGender: user?.preferredGender || "any",
    preferredCountry: user?.preferredCountry || "any"
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");
      setError("");

      const { data } = await api.put("/api/auth/profile", {
        ...form,
        age: Number(form.age)
      });

      updateUser(data.user);

      setMessage("Profile updated successfully!");

    } catch (err) {
      setError(
        err.response?.data?.message || "Profile update failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">

      <div className="profile-card">

        <div className="profile-heading">
          <div className="profile-icon">
            <User size={30} />
          </div>

          <div>
            <h2>My Profile</h2>
            <p>Manage your account and matching preferences.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          <label>Full Name</label>

          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>

          <input
            value={user?.email || ""}
            disabled
          />

          <label>Age</label>

          <input
            type="number"
            name="age"
            value={form.age}
            min="18"
            max="100"
            onChange={handleChange}
            required
          />

          <label>Gender</label>

          <input
            value={user?.gender || ""}
            disabled
          />

          <label>Preferred Gender</label>

          <select
            name="preferredGender"
            value={form.preferredGender}
            onChange={handleChange}
          >
            <option value="any">Everyone</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>

          <label>Preferred Country</label>

          <select
            name="preferredCountry"
            value={form.preferredCountry}
            onChange={handleChange}
          >
            <option value="any">Any Country</option>
            <option value="India">India</option>
            <option value="United States">United States</option>
            <option value="United Kingdom">United Kingdom</option>
            <option value="Canada">Canada</option>
            <option value="Australia">Australia</option>
            <option value="Pakistan">Pakistan</option>
            <option value="Bangladesh">Bangladesh</option>
          </select>

          {message && (
            <p className="success-message">{message}</p>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            <Save size={18} />
            {loading ? "Saving..." : "Save Changes"}
          </button>

        </form>

      </div>

    </div>
  );
}

export default Profile;
