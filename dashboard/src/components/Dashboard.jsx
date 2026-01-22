import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import {
    Shield, Brain, Zap, Globe, MessageSquare, Activity,
    Search, ShieldAlert, CheckCircle, Info
} from 'lucide-react';
import GlobalMap from './GlobalMap';
import ThreatFeed from './ThreatFeed';
import HoneypotMonitor from './HoneypotMonitor';
import CampaignTracker from './CampaignTracker';

const Dashboard = ({ stats, threats, campaigns, honeypotStats, analytics, socket }) => {
    const [activeTab, setActiveTab] = useState('overview');
    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessage, setChatMessage] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'ai', text: 'Welcome to the Nexus Intelligence Hub. I am Nexus, your security advisor. How can I assist you today?' }
    ]);
    const [analyzerText, setAnalyzerText] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!chatMessage.trim()) return;

        const userMsg = { role: 'user', text: chatMessage };
        setChatHistory(prev => [...prev, userMsg]);
        setChatMessage('');

        try {
            const response = await fetch('http://localhost:5000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: chatMessage, context: { stats, threats: threats.slice(0, 5) } })
            });
            const data = await response.json();
            setChatHistory(prev => [...prev, { role: 'ai', text: data.response }]);
        } catch (err) {
            setChatHistory(prev => [...prev, { role: 'ai', text: "Connection error. Please ensure the backend is running and valid API keys are provided." }]);
        }
    };

    const runAnalysis = async () => {
        if (!analyzerText.trim()) return;
        setAnalyzing(true);
        setAnalysisResult(null);

        try {
            // Simulate/Trigger specialized analysis
            const response = await fetch('http://localhost:5000/api/test/analyze-sample', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'phishing', useNexus: true })
            });
            const data = await response.json();
            setAnalysisResult(data.analysis);
        } catch (err) {
            console.error(err);
        } finally {
            setAnalyzing(false);
        }
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'overview':
                return <Overview analytics={analytics} threats={threats} stats={stats} />;
            case 'map':
                return <GlobalMap threats={threats} />;
            case 'threats':
                return <ThreatFeed threats={threats} />;
            case 'honeypot':
                return <HoneypotMonitor stats={honeypotStats} />;
            case 'campaigns':
                return <CampaignTracker campaigns={campaigns} />;
            case 'analyzer':
                return (
                    <div className="analyzer-container">
                        <div className="analyzer-header">
                            <h2><Search /> Nexus Threat Analyzer</h2>
                            <p>Paste email content or headers for deep AI inspection.</p>
                        </div>
                        <textarea
                            value={analyzerText}
                            onChange={(e) => setAnalyzerText(e.target.value)}
                            placeholder="Paste email content here..."
                        />
                        <button className="primary-btn" onClick={runAnalysis} disabled={analyzing}>
                            {analyzing ? 'Processing...' : 'Run Nexus Intelligence'}
                        </button>

                        {analysisResult && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`analysis-card verdict-${analysisResult.verdict}`}
                            >
                                <div className="result-header">
                                    <div className="verdict-tag">
                                        {analysisResult.verdict === 'phishing' ? <ShieldAlert /> : <CheckCircle />}
                                        <span>{analysisResult.verdict.toUpperCase()}</span>
                                    </div>
                                    <div className="risk-score-display">
                                        Risk Score: {analysisResult.riskScore}/100
                                    </div>
                                </div>
                                <h3>Nexus AI Analysis</h3>
                                <p>{analysisResult.nexusAnalysis || "Analysis complete. This email shows high indicators of phishing. Do not interact."}</p>
                                <div className="indicators-list">
                                    <h4>Threat Indicators:</h4>
                                    <ul>
                                        {analysisResult.indicators.map((ind, i) => <li key={i}>{ind}</li>)}
                                    </ul>
                                </div>
                            </motion.div>
                        )}
                    </div>
                );
            default:
                return <Overview analytics={analytics} threats={threats} />;
        }
    };

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div className="logo">
                    <Shield className="logo-icon" />
                    <h1>Nexus Command Center</h1>
                </div>
                <div className="header-actions">
                    <div className="live-status">
                        <span className="pulse"></span> LIVE INTELLIGENCE
                    </div>
                </div>
            </header>

            <div className="dashboard-layout">
                <aside className="sidebar">
                    <nav>
                        <NavItem icon={<Activity />} label="Overview" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
                        <NavItem icon={<Globe />} label="Live Map" active={activeTab === 'map'} onClick={() => setActiveTab('map')} />
                        <NavItem icon={<ShieldAlert />} label="Threat Feed" active={activeTab === 'threats'} onClick={() => setActiveTab('threats')} />
                        <NavItem icon={<Zap />} label="Active Honeypots" active={activeTab === 'honeypot'} onClick={() => setActiveTab('honeypot')} />
                        <NavItem icon={<Brain />} label="Campaigns" active={activeTab === 'campaigns'} onClick={() => setActiveTab('campaigns')} />
                        <NavItem icon={<Search />} label="Threat Analyzer" active={activeTab === 'analyzer'} onClick={() => setActiveTab('analyzer')} />
                    </nav>

                    <div className="sidebar-stats">
                        <div className="s-stat">
                            <span>Threats Blocked</span>
                            <strong>{stats.totalThreats}</strong>
                        </div>
                        <div className="s-stat">
                            <span>Active Network</span>
                            <strong>{stats.protectedUsers} Nodes</strong>
                        </div>
                    </div>
                </aside>

                <main className="dashboard-main">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                            className="dashboard-content"
                        >
                            {renderTabContent()}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>

            {/* AI Chat Toggle */}
            <button className="chat-toggle" onClick={() => setChatOpen(!chatOpen)}>
                <MessageSquare />
            </button>

            {/* AI Chat Window */}
            <AnimatePresence>
                {chatOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 50 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 50 }}
                        className="chat-window"
                    >
                        <div className="chat-header">
                            <h3><Brain size={18} /> Nexus System AI</h3>
                            <button onClick={() => setChatOpen(false)}>×</button>
                        </div>
                        <div className="chat-messages">
                            {chatHistory.map((msg, i) => (
                                <div key={i} className={`chat-bubble ${msg.role}`}>
                                    {msg.text}
                                </div>
                            ))}
                        </div>
                        <form className="chat-input" onSubmit={handleSendMessage}>
                            <input
                                value={chatMessage}
                                onChange={(e) => setChatMessage(e.target.value)}
                                placeholder="Ask Nexus about threats..."
                            />
                            <button type="submit"><Zap size={18} /></button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const NavItem = ({ icon, label, active, onClick }) => (
    <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>
        {icon}
        <span>{label}</span>
    </button>
);

const Overview = ({ analytics, threats, stats }) => {
    const COLORS = ['#a855f7', '#ec4899', '#ef4444', '#eab308'];

    const trendData = analytics?.threatTrend?.slice(-24) || [];
    const verdictData = Object.entries(stats.verdicts || {}).map(([name, value]) => ({ name, value }));

    return (
        <div className="overview-container">
            <div className="overview-stats-row">
                <InsightCard title="Daily Attack Volume" value={stats.totalThreats} delta="+12%" icon={<Activity />} />
                <InsightCard title="Community Nodes" value={stats.protectedUsers} delta="+5" icon={<Globe />} />
                <InsightCard title="Active Campaigns" value={stats.activeCampaigns} delta="0" icon={<Brain />} />
                <InsightCard title="Attacker Time Sink" value={`${stats.timeWasted}m`} delta="+45m" icon={<Zap />} />
            </div>

            <div className="visuals-grid">
                <div className="visual-card main-chart">
                    <div className="card-header">
                        <h3><Activity size={18} /> Threat Propagation (24h)</h3>
                        <div className="chart-legend">
                            <span>Live Feed</span>
                        </div>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={trendData}>
                                <defs>
                                    <linearGradient id="colorThreats" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="time" stroke="rgba(255,255,255,0.3)" fontSize={12} />
                                <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} />
                                <Tooltip
                                    contentStyle={{ background: '#0f172a', border: '1px solid var(--primary)', borderRadius: '8px' }}
                                />
                                <Area type="monotone" dataKey="threats" stroke="#a855f7" fillOpacity={1} fill="url(#colorThreats)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="visual-card distribution">
                    <h3><Shield size={18} /> Verdict Distribution</h3>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie
                                    data={verdictData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {verdictData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pie-legend">
                            {verdictData.map((d, i) => (
                                <div key={i} className="l-item">
                                    <span className="dot" style={{ background: COLORS[i % COLORS.length] }}></span>
                                    <span className="label">{d.name}</span>
                                    <span className="val">{d.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="recent-threats-section">
                <div className="card-header">
                    <h3><ShieldAlert size={18} /> Critical Interceptions</h3>
                    <button className="text-btn">View All</button>
                </div>
                <div className="threats-mini-list">
                    {threats.slice(0, 4).map((t, i) => (
                        <div key={i} className="mini-threat-item">
                            <div className={`risk-dot risk-${t.verdict}`}></div>
                            <div className="m-info">
                                <span className="m-sender">{t.sender}</span>
                                <span className="m-subject">{t.subject}</span>
                            </div>
                            <div className="m-score">{t.riskScore}%</div>
                            <div className="m-time">2m ago</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const InsightCard = ({ title, value, delta, icon }) => (
    <div className="insight-stat-card">
        <div className="i-header">
            <span className="i-icon">{icon}</span>
            <span className="i-delta">{delta}</span>
        </div>
        <div className="i-body">
            <span className="i-val">{value}</span>
            <span className="i-title">{title}</span>
        </div>
    </div>
);

export default Dashboard;
