import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Zap, Globe, Lock, AppWindow, Cpu } from 'lucide-react';

const LandingPage = ({ onEnterDashboard }) => {
    return (
        <div className="landing-page">
            <nav className="landing-nav">
                <div className="logo">
                    <Shield className="logo-icon-svg" />
                    <span>PHISHGUARD</span>
                </div>
                <button className="nav-btn" onClick={onEnterDashboard}>Launch Nexus</button>
            </nav>

            <header className="hero">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="hero-content"
                >
                    <div className="badge">Nexus AI Intelligence Enabled</div>
                    <h1>Next-Gen <span className="gradient-text">Anti-Phishing</span> Nexus</h1>
                    <p>Real-time collaborative threat intelligence, powered by Gemini AI. Protect your organization from the most sophisticated social engineering attacks.</p>
                    <div className="hero-actions">
                        <button className="primary-btn" onClick={onEnterDashboard}>Enter Command Center</button>
                        <button className="secondary-btn">Watch Introduction</button>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 1, delay: 0.2 }}
                    className="hero-visual"
                >
                    <div className="visual-circle"></div>
                    <div className="visual-shield">
                        <Shield size={120} />
                    </div>
                    <div className="floating-icons">
                        <Zap className="float-1" />
                        <Globe className="float-2" />
                        <Cpu className="float-3" />
                    </div>
                </motion.div>
            </header>

            <section className="features">
                <h2>Advanced Protection Layers</h2>
                <div className="features-grid">
                    <FeatureCard
                        icon={<Cpu />}
                        title="Nexus AI Engine"
                        description="Deep semantic analysis using Gemini to detect linguistic patterns and emotional manipulation techniques."
                    />
                    <FeatureCard
                        icon={<Globe />}
                        title="Collaborative Intel"
                        description="Real-time threat sharing across the entire Nexus network. Once a threat is detected, everyone is protected."
                    />
                    <FeatureCard
                        icon={<Zap />}
                        title="Active Honeypots"
                        description="AI-driven systems that engage attackers, wasting their time and gathering valuable tactic intelligence."
                    />
                    <FeatureCard
                        icon={<Lock />}
                        title="Zero-Trust Verification"
                        description="Advanced sender verification and domain analysis to expose lookalike and spoofing attempts."
                    />
                    <FeatureCard
                        icon={<AppWindow />}
                        title="Chrome Integration"
                        description="Seamless browser extension that protects your users directly inside their email client."
                    />
                    <FeatureCard
                        icon={<Shield />}
                        title="Persistent Defense"
                        description="Long-term threat tracking and campaign clustering to predict and block future attack vectors."
                    />
                </div>
            </section>

            <section className="stats-preview">
                <div className="stat-item">
                    <span className="stat-number">95%</span>
                    <span className="stat-label">Detection Accuracy</span>
                </div>
                <div className="stat-item">
                    <span className="stat-number">&lt; 1ms</span>
                    <span className="stat-label">Analysis Latency</span>
                </div>
                <div className="stat-item">
                    <span className="stat-number">10k+</span>
                    <span className="stat-label">Threats Tracked</span>
                </div>
            </section>

            <footer className="landing-footer">
                <p>&copy; 2026 PhishGuard Nexus. Secure your future.</p>
            </footer>
        </div>
    );
};

const FeatureCard = ({ icon, title, description }) => (
    <motion.div
        whileHover={{ y: -10 }}
        className="feature-card"
    >
        <div className="feature-icon">{icon}</div>
        <h3>{title}</h3>
        <p>{description}</p>
    </motion.div>
);

export default LandingPage;
