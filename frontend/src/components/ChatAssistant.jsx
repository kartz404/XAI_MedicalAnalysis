import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import '../styles/dashboard.css';

const ChatAssistant = ({ analysisResult, token }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', text: "Hello! I'm your Medical AI Assistant. I've analyzed your report. Feel free to ask me anything about the findings!" }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            // Prepare Context
            const contextSummary = analysisResult?.clinical_summary || "No summary available.";
            const contextParams = analysisResult?.detailed_parameters || [];

            const response = await fetch('http://127.0.0.1:8000/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    message: userMessage.text,
                    context_summary: contextSummary,
                    context_params: contextParams,
                    history: messages.map(m => ({ role: m.role, content: m.text }))
                })
            });

            if (response.ok) {
                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let done = false;

                // Add an empty assistant message to hold the streaming text
                setMessages(prev => [...prev, { role: 'assistant', text: '' }]);
                setLoading(false); // Enable input while receiving stream

                while (!done) {
                    const { value, done: readerDone } = await reader.read();
                    done = readerDone;
                    if (value) {
                        const chunk = decoder.decode(value, { stream: true });
                        setMessages(prev => {
                            const newMessages = [...prev];
                            newMessages[newMessages.length - 1].text += chunk;
                            return newMessages;
                        });
                    }
                }
            } else {
                setMessages(prev => [...prev, { role: 'assistant', text: "I'm having trouble connecting to the server. Please try again." }]);
                setLoading(false);
            }

        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'assistant', text: "Error sending message." }]);
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') handleSend();
    };

    return (
        <div className={`chat-widget-container ${isOpen ? 'open' : ''}`}>
            {!isOpen && (
                <button className="chat-fab" onClick={() => setIsOpen(true)}>
                    <MessageSquare size={24} />
                    <span className="chat-fab-label">Chat with AI</span>
                </button>
            )}

            {isOpen && (
                <div className="chat-window">
                    <div className="chat-header">
                        <div className="chat-title">
                            <Bot size={20} />
                            <span>Medical AI Assistant</span>
                        </div>
                        <button className="chat-close" onClick={() => setIsOpen(false)}>
                            <X size={18} />
                        </button>
                    </div>

                    <div className="chat-messages">
                        {messages.map((msg, index) => (
                            <div key={index} className={`chat-message ${msg.role}`}>
                                <div className="message-avatar">
                                    {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                                </div>
                                <div className="message-bubble">
                                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="chat-message assistant">
                                <div className="message-avatar"><Bot size={16} /></div>
                                <div className="message-bubble typing">Thinking...</div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="chat-input-area">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Ask about your report..."
                            className="chat-input"
                        />
                        <button className="chat-send" onClick={handleSend} disabled={loading}>
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            )}

            <style jsx>{`
                .chat-widget-container {
                    position: fixed;
                    bottom: 2rem;
                    right: 2rem;
                    z-index: 1000;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                }
                .chat-fab {
                    background: linear-gradient(135deg, #0ea5e9, #2563eb);
                    color: white;
                    border: none;
                    border-radius: 50px;
                    padding: 1rem 1.5rem;
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    cursor: pointer;
                    box-shadow: 0 4px 15px rgba(14, 165, 233, 0.4);
                    transition: transform 0.2s;
                }
                .chat-fab:hover {
                    transform: scale(1.05);
                }
                .chat-window {
                    width: 350px;
                    height: 500px;
                    background: #1e293b; /* Dark Slate */
                    border-radius: 16px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                    border: 1px solid #334155;
                }
                .chat-header {
                    background: #0f172a;
                    padding: 1rem;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 1px solid #334155;
                }
                .chat-title {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    font-weight: 600;
                    color: #e2e8f0;
                }
                .chat-close {
                    background: none;
                    border: none;
                    color: #94a3b8;
                    cursor: pointer;
                }
                .chat-messages {
                    flex: 1;
                    padding: 1rem;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                    background: #1e293b;
                }
                .chat-message {
                    display: flex;
                    gap: 0.5rem;
                    max-width: 85%;
                }
                .chat-message.user {
                    align-self: flex-end;
                    flex-direction: row-reverse;
                }
                .message-avatar {
                    width: 24px;
                    height: 24px;
                    background: #334155;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #cbd5e1;
                    flex-shrink: 0;
                }
                .chat-message.user .message-avatar {
                    background: #0ea5e9;
                    color: white;
                }
                .message-bubble {
                    background: #334155;
                    padding: 0.75rem 1rem;
                    border-radius: 12px;
                    border-top-left-radius: 2px;
                    color: #e2e8f0;
                    font-size: 0.9rem;
                    line-height: 1.5;
                }
                .chat-message.user .message-bubble {
                    background: #0284c7;
                    color: white;
                    border-top-left-radius: 12px;
                    border-top-right-radius: 2px;
                }
                .chat-input-area {
                    padding: 0.75rem;
                    border-top: 1px solid #334155;
                    display: flex;
                    gap: 0.5rem;
                    background: #0f172a;
                }
                .chat-input {
                    flex: 1;
                    background: #1e293b;
                    border: 1px solid #334155;
                    border-radius: 8px;
                    padding: 0.5rem 0.75rem;
                    color: white;
                    outline: none;
                }
                .chat-input:focus {
                    border-color: #0ea5e9;
                }
                .chat-send {
                    background: #0ea5e9;
                    border: none;
                    color: white;
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                }
                .chat-send:disabled {
                    background: #64748b;
                    cursor: not-allowed;
                }
            `}</style>
        </div>
    );
};

export default ChatAssistant;
