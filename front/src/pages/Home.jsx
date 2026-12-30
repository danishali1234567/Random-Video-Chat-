
import { Link } from "react-router-dom";
import {
  Video,
  Globe,
  ShieldCheck,
  Users,
  MessageCircle,
  ArrowRight,
  Zap
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Home() {
  const { user } = useAuth();

  return (
    <div className="home-page">

      <section className="hero-section">

        <div className="hero-content">

          <span className="hero-badge">
            <span className="online-dot"></span>
            Meet people around the world
          </span>

          <h1>
            Meet New People.
            <br />
            <span>Make Real Connections.</span>
          </h1>

          <p>
            Connect with random people through live video
            conversations. Discover new cultures, make friends
            and enjoy meaningful conversations.
          </p>

          <div className="hero-buttons">

            <Link
              to={user ? "/chat" : "/register"}
              className="primary-btn"
            >
              <Video size={19} />
              Start Video Chat
              <ArrowRight size={18} />
            </Link>

            <Link to="/login" className="secondary-btn">
              Login
            </Link>

          </div>

          <div className="hero-stats">
            <div>
              <strong>1:1</strong>
              <span>Video Chat</span>
            </div>

            <div>
              <strong>Global</strong>
              <span>Connections</span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>Availability</span>
            </div>
          </div>

        </div>

        <div className="hero-visual">

          <div className="visual-glow"></div>

          <div className="floating-card card-one">
            <Globe size={22} />
            <div>
              <strong>Worldwide</strong>
              <span>Connect globally</span>
            </div>
          </div>

          <div className="main-visual-card">
            <div className="visual-video visual-video-one">
              <Users size={65} />
              <span>You</span>
            </div>

            <div className="visual-center">
              <Video size={24} />
            </div>

            <div className="visual-video visual-video-two">
              <MessageCircle size={65} />
              <span>Stranger</span>
            </div>

            <div className="visual-caption">
              <span className="online-dot"></span>
              Ready to connect
            </div>
          </div>

          <div className="floating-card card-two">
            <Zap size={22} />
            <div>
              <strong>Instant Match</strong>
              <span>Meet someone new</span>
            </div>
          </div>

        </div>

      </section>

      <section className="features-section" id="features">

        <div className="section-heading">
          <span>OUR FEATURES</span>
          <h2>Everything You Need</h2>
          <p>
            A simple way to discover new people and enjoy
            conversations online.
          </p>
        </div>

        <div className="features-grid">

          <div className="feature-card">
            <div className="feature-icon">
              <Video />
            </div>
            <h3>Live Video Chat</h3>
            <p>
              Enjoy real-time video and audio conversations
              with random people.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <Globe />
            </div>
            <h3>Global Matching</h3>
            <p>
              Meet people from different countries and
              discover new cultures.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <MessageCircle />
            </div>
            <h3>Live Messaging</h3>
            <p>
              Send messages while enjoying your video
              conversation.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">
              <ShieldCheck />
            </div>
            <h3>Safety Tools</h3>
            <p>
              Block and report inappropriate users
              whenever necessary.
            </p>
          </div>

        </div>

      </section>

      <section className="cta-section">
        <h2>Ready to Meet Someone New?</h2>
        <p>
          Start your next conversation today.
        </p>

        <Link
          to={user ? "/chat" : "/register"}
          className="primary-btn"
        >
          Get Started <ArrowRight size={18} />
        </Link>
      </section>

      <footer className="footer">
        <Link to="/" className="footer-logo">
          RandomMeet
        </Link>

        <p>
          Connect responsibly. Respect everyone.
        </p>

        <span>© 2026 RandomMeet. All rights reserved.</span>
      </footer>

    </div>
  );
}

export default Home;
