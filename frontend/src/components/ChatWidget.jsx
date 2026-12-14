import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageSquare, X, Send, Minimize2, Users,
  Check, CheckCheck, Pencil, Trash2, Forward, Reply, Copy, Search,
  Pin, PinOff, CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import { SocialMediaIconBadge } from './SocialMediaIcon';
import './ChatWidget.css';

export function ChatWidget({ currentUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [contactsData, setContactsData] = useState({
    current_user_role: '',
    total_unread: 0,
    contacts: [],
    super_admins: [],
    group_members: []
  });
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [statusToast, setStatusToast] = useState('');

  // Telegram-style action states
  const [editingMessage, setEditingMessage] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [forwardSelectedIds, setForwardSelectedIds] = useState([]);
  const [forwardSearch, setForwardSearch] = useState('');
  const [forwarding, setForwarding] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(null);
  const [deleteForRecipient, setDeleteForRecipient] = useState(false);
  const [rememberDeleteChoice, setRememberDeleteChoice] = useState(false);
  const [deletingMessages, setDeletingMessages] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedMsgIds, setSelectedMsgIds] = useState([]);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [socialLinks, setSocialLinks] = useState([]);

  const chatWindowRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const messageRefs = useRef({});
  const prevMessageCountRef = useRef(0);
  const prevRecipientRef = useRef('');

  const showToast = useCallback((text) => {
    setStatusToast(text);
    setTimeout(() => {
      setStatusToast(prev => (prev === text ? '' : prev));
    }, 2400);
  }, []);

  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  // Scroll only when switching conversations or when new messages arrive while near bottom
  useEffect(() => {
    const recipientChanged = prevRecipientRef.current !== selectedRecipientId;
    const countIncreased = messages.length > prevMessageCountRef.current;

    if (recipientChanged && messages.length > 0) {
      scrollToBottom('auto');
    } else if (countIncreased) {
      const container = messagesContainerRef.current;
      if (container) {
        const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
        if (distanceFromBottom < 140) {
          scrollToBottom('smooth');
        }
      } else {
        scrollToBottom('smooth');
      }
    }

    prevRecipientRef.current = selectedRecipientId;
    prevMessageCountRef.current = messages.length;
  }, [messages, selectedRecipientId]);

  const loadContacts = useCallback(async () => {
    try {
      const data = await api.getChatContacts();
      setContactsData(data);

      setSelectedRecipientId(prev => {
        if (prev) return prev;
        if (data.current_user_role === 'ORGANIZER') {
          if (data.super_admins && data.super_admins.length > 0) {
            return data.super_admins[0].id;
          }
          if (data.group_members && data.group_members.length > 0) {
            return data.group_members[0].id;
          }
        } else if (data.contacts && data.contacts.length > 0) {
          return data.contacts[0].id;
        }
        return '';
      });
    } catch (err) {
      console.error('Failed to load chat contacts:', err);
    }
  }, []);

  const loadMessages = useCallback(async (recipientId, { silent = false } = {}) => {
    if (!recipientId) return;
    try {
      if (!silent) {
        setLoadingMessages(true);
        setChatError('');
      }
      const res = await api.getChatMessages(recipientId);
      setMessages(res.messages || []);
    } catch (err) {
      console.error('Failed to load chat messages:', err);
      if (!silent) {
        setChatError(err.message || 'Could not load messages.');
      }
    } finally {
      if (!silent) {
        setLoadingMessages(false);
      }
    }
  }, []);

  // Poll contacts
  useEffect(() => {
    loadContacts();
    const interval = setInterval(() => {
      loadContacts();
    }, isOpen ? 4000 : 25000);
    return () => clearInterval(interval);
  }, [isOpen, loadContacts]);

  // Load Super Admin social channels when chat opens
  useEffect(() => {
    if (!isOpen) return;
    api.getPublicSocialMedia()
      .then((data) => {
        if (Array.isArray(data)) setSocialLinks(data);
      })
      .catch(() => {});
  }, [isOpen]);

  // Load and silently poll messages in the active conversation (live seen receipts, edits, deletes)
  useEffect(() => {
    if (!isOpen || !selectedRecipientId) return;
    loadMessages(selectedRecipientId, { silent: false });
    const msgInterval = setInterval(() => {
      loadMessages(selectedRecipientId, { silent: true });
    }, 3000);
    return () => clearInterval(msgInterval);
  }, [isOpen, selectedRecipientId, loadMessages]);

  // Close context menu / dialogs on Escape or outside click
  useEffect(() => {
    if (!contextMenu && !deleteDialog) return undefined;
    const handleGlobalClick = () => setContextMenu(null);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setContextMenu(null);
        setDeleteDialog(null);
      }
    };
    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [contextMenu, deleteDialog]);

  // Clear pending compose modes when switching recipient
  const handleSelectRecipient = (newRecipientId) => {
    setSelectedRecipientId(newRecipientId);
    setEditingMessage(null);
    setReplyingTo(null);
    setDeleteDialog(null);
    setContextMenu(null);
    setIsSelectMode(false);
    setSelectedMsgIds([]);
    setInputText('');
    setChatError('');
  };

  const getActiveContact = (recipientId = selectedRecipientId) => (
    contactsData.super_admins?.find(c => c.id === recipientId) ||
    contactsData.group_members?.find(c => c.id === recipientId) ||
    contactsData.contacts?.find(c => c.id === recipientId)
  );

  // Send new message OR save edited message
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || !selectedRecipientId || sending) return;

    setSending(true);
    setChatError('');

    try {
      if (editingMessage) {
        if (trimmed === editingMessage.message) {
          setEditingMessage(null);
          setInputText('');
          setSending(false);
          return;
        }
        const updated = await api.editChatMessage(editingMessage.id, trimmed);
        setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
        setEditingMessage(null);
        setInputText('');
        showToast('Message updated');
        loadContacts();
      } else {
        const activeContact = getActiveContact();
        const groupId = activeContact?.group_id || null;
        const replyId = replyingTo?.id || null;

        setInputText('');
        setReplyingTo(null);

        const newMsg = await api.sendChatMessage(selectedRecipientId, trimmed, groupId, replyId);
        setMessages(prev => [...prev, newMsg]);
        loadContacts();
      }
    } catch (err) {
      console.error('Failed to submit chat message:', err);
      setChatError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  // Start editing a sent message
  const startEdit = (msg) => {
    setReplyingTo(null);
    setDeleteDialog(null);
    setContextMenu(null);
    setEditingMessage(msg);
    setInputText(msg.message);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // Start replying/quoting a message
  const startReply = (msg) => {
    setEditingMessage(null);
    setDeleteDialog(null);
    setContextMenu(null);
    setReplyingTo(msg);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // Cancel edit or reply
  const cancelComposerMode = () => {
    if (editingMessage) {
      setEditingMessage(null);
      setInputText('');
    }
    if (replyingTo) {
      setReplyingTo(null);
    }
  };

  // Copy message text
  const handleCopy = async (msg) => {
    setContextMenu(null);
    try {
      await navigator.clipboard.writeText(msg.message);
      showToast('Copied to clipboard');
    } catch {
      showToast('Copy unavailable');
    }
  };

  // Pin / Unpin message
  const handleTogglePin = async (msg, explicitState = null) => {
    setContextMenu(null);
    try {
      const updated = await api.togglePinChatMessage(msg.id, explicitState);
      setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
      showToast(updated.is_pinned ? 'Message pinned' : 'Message unpinned');
    } catch (err) {
      console.error('Failed to pin message:', err);
      setChatError(err.message || 'Could not update pin state.');
    }
  };

  // Enter multi-select mode from right-click menu
  const handleEnterSelectMode = (msg) => {
    setContextMenu(null);
    setIsSelectMode(true);
    setSelectedMsgIds(prev => (prev.includes(msg.id) ? prev : [...prev, msg.id]));
  };

  const toggleMessageSelection = (msgId) => {
    setSelectedMsgIds(prev => (
      prev.includes(msgId) ? prev.filter(id => id !== msgId) : [...prev, msgId]
    ));
  };

  const exitSelectMode = () => {
    setIsSelectMode(false);
    setSelectedMsgIds([]);
  };

  const handleCopySelected = async () => {
    const selectedMsgs = messages.filter(m => selectedMsgIds.includes(m.id));
    if (selectedMsgs.length === 0) return;
    try {
      await navigator.clipboard.writeText(selectedMsgs.map(m => m.message).join('\n'));
      showToast(`Copied ${selectedMsgs.length} message${selectedMsgs.length > 1 ? 's' : ''}`);
      exitSelectMode();
    } catch {
      showToast('Copy unavailable');
    }
  };

  // Open Telegram-style Delete Confirmation Dialog
  const openDeleteDialog = (targetMessages) => {
    const list = Array.isArray(targetMessages) ? targetMessages : [targetMessages];
    if (list.length === 0) return;
    setContextMenu(null);

    const hasSenderOwned = list.some(
      m => String(m.sender) === String(currentUser?.id) || m.sender_email === currentUser?.email
    );
    const remembered = localStorage.getItem('equb_chat_delete_remember') === 'true';
    const rememberedForAll = localStorage.getItem('equb_chat_delete_for_all') === 'true';

    setRememberDeleteChoice(remembered);
    setDeleteForRecipient(hasSenderOwned ? (remembered ? rememberedForAll : false) : false);
    setDeleteDialog({
      messageIds: list.map(m => m.id),
      hasSenderOwned
    });
  };

  // Confirm Telegram Delete (for me vs also for recipient)
  const handleConfirmDeleteDialog = async () => {
    if (!deleteDialog || deletingMessages) return;
    setDeletingMessages(true);
    setChatError('');

    if (rememberDeleteChoice) {
      localStorage.setItem('equb_chat_delete_remember', 'true');
      localStorage.setItem('equb_chat_delete_for_all', deleteForRecipient ? 'true' : 'false');
    } else {
      localStorage.removeItem('equb_chat_delete_remember');
      localStorage.removeItem('equb_chat_delete_for_all');
    }

    const { messageIds, hasSenderOwned } = deleteDialog;
    const deleteAll = hasSenderOwned && deleteForRecipient;

    try {
      if (messageIds.length === 1) {
        const messageId = messageIds[0];
        await api.deleteChatMessage(messageId, deleteAll ? 'everyone' : 'self');
      } else {
        await api.bulkDeleteChatMessages(messageIds, deleteAll);
      }

      const idSet = new Set(messageIds);
      setMessages(prev => prev.filter(m => !idSet.has(m.id)));
      if (editingMessage && idSet.has(editingMessage.id)) {
        setEditingMessage(null);
        setInputText('');
      }
      if (replyingTo && idSet.has(replyingTo.id)) {
        setReplyingTo(null);
      }
      setDeleteDialog(null);
      exitSelectMode();
      showToast(
        messageIds.length > 1
          ? `Deleted ${messageIds.length} messages`
          : (deleteAll ? 'Message deleted for everyone' : 'Message deleted for you')
      );
      loadContacts();
    } catch (err) {
      console.error('Failed to delete message(s):', err);
      setChatError(err.message || 'Could not delete message.');
      setDeleteDialog(null);
    } finally {
      setDeletingMessages(false);
    }
  };

  // Open right-click context menu positioned safely inside chat window
  const handleMessageContextMenu = (e, msg) => {
    e.preventDefault();
    e.stopPropagation();
    const containerEl = chatWindowRef.current;
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    const menuWidth = 178;
    const menuHeight = 250;
    let x = e.clientX - rect.left;
    let y = e.clientY - rect.top;
    if (x + menuWidth > rect.width - 8) x = Math.max(8, rect.width - menuWidth - 8);
    if (y + menuHeight > rect.height - 8) y = Math.max(8, rect.height - menuHeight - 8);
    setContextMenu({ msg, x, y });
  };

  // Open forward modal
  const openForwardModal = (msg) => {
    setContextMenu(null);
    setDeleteDialog(null);
    setForwardingMessage(msg);
    setForwardSelectedIds([]);
    setForwardSearch('');
  };

  const toggleForwardRecipient = (id) => {
    setForwardSelectedIds(prev => (
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    ));
  };

  const handleConfirmForward = async () => {
    if (!forwardingMessage || forwardSelectedIds.length === 0 || forwarding) return;
    setForwarding(true);
    setChatError('');
    try {
      const res = await api.forwardChatMessage(forwardingMessage.id, forwardSelectedIds);
      // If forwarded to the currently open conversation too, append it immediately
      if (forwardSelectedIds.includes(selectedRecipientId) && Array.isArray(res.messages)) {
        const currentThreadMsgs = res.messages.filter(m => String(m.recipient) === String(selectedRecipientId));
        if (currentThreadMsgs.length > 0) {
          setMessages(prev => [...prev, ...currentThreadMsgs]);
        }
      }
      const count = res.forwarded_count || forwardSelectedIds.length;
      setForwardingMessage(null);
      setForwardSelectedIds([]);
      showToast(`Forwarded to ${count} contact${count > 1 ? 's' : ''}`);
      loadContacts();
    } catch (err) {
      console.error('Failed to forward message:', err);
      setChatError(err.message || 'Could not forward message.');
    } finally {
      setForwarding(false);
    }
  };

  const scrollToMessage = (targetId) => {
    const el = messageRefs.current[targetId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(targetId);
      setTimeout(() => {
        setHighlightedMsgId(prev => (prev === targetId ? null : prev));
      }, 1500);
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Escape' && (editingMessage || replyingTo)) {
      e.preventDefault();
      cancelComposerMode();
    }
  };

  const activeRecipient = getActiveContact();
  const pinnedMessages = messages.filter(m => m.is_pinned);
  const latestPinnedMsg = pinnedMessages.length > 0 ? pinnedMessages[pinnedMessages.length - 1] : null;

  // Deduplicated contacts available for forwarding
  const forwardableContacts = (contactsData.contacts || []).filter(c => {
    const q = forwardSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.role_label || '').toLowerCase().includes(q) ||
      (c.group_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <>
      {/* Floating Chat Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          className="equb-chat-launcher"
          onClick={() => setIsOpen(true)}
          title="Open Equb Chat"
        >
          <MessageSquare size={18} />
          <span>Chat</span>
          {contactsData.total_unread > 0 && (
            <span className="equb-chat-badge">{contactsData.total_unread}</span>
          )}
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="equb-chat-window" ref={chatWindowRef} onClick={() => setContextMenu(null)}>
          {/* Header */}
          <div className="equb-chat-header">
            <div className="equb-chat-title-wrap">
              <MessageSquare size={18} color="#60a5fa" />
              <h4 className="equb-chat-title">Equb Chat</h4>
            </div>
            <div className="equb-chat-header-actions">
              <button
                type="button"
                className="equb-chat-header-btn"
                onClick={() => setIsOpen(false)}
                title="Minimize chat"
              >
                <Minimize2 size={16} />
              </button>
              <button
                type="button"
                className="equb-chat-header-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Recipient Dropdown Selector */}
          <div className="equb-chat-selector-bar">
            {contactsData.current_user_role === 'ORGANIZER' && (
              <>
                <label className="equb-chat-selector-label">Chat With:</label>
                <select
                  className="equb-chat-select"
                  value={selectedRecipientId}
                  onChange={(e) => handleSelectRecipient(e.target.value)}
                >
                  <optgroup label="🛡️ Platform Super Admin">
                    {contactsData.super_admins?.map(sa => (
                      <option key={sa.id} value={sa.id}>
                        🛡️ {sa.full_name} {sa.unread_count > 0 ? `(${sa.unread_count} new)` : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="👥 Group Members & Treasurers">
                    {contactsData.group_members?.map(gm => (
                      <option key={`${gm.id}-${gm.group_id}`} value={gm.id}>
                        {gm.role === 'TREASURER' ? '💰' : '👤'} {gm.full_name} — {gm.role_label} ({gm.group_name}) {gm.unread_count > 0 ? `(${gm.unread_count} new)` : ''}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </>
            )}

            {contactsData.current_user_role === 'SUPER_ADMIN' && (
              <>
                <label className="equb-chat-selector-label">Select Organizer:</label>
                <select
                  className="equb-chat-select"
                  value={selectedRecipientId}
                  onChange={(e) => handleSelectRecipient(e.target.value)}
                >
                  {contactsData.contacts?.map(org => (
                    <option key={org.id} value={org.id}>
                      👤 {org.full_name} ({org.group_name || org.email}) {org.unread_count > 0 ? `(${org.unread_count} new)` : ''}
                    </option>
                  ))}
                  {(!contactsData.contacts || contactsData.contacts.length === 0) && (
                    <option value="" disabled>No active organizers available</option>
                  )}
                </select>
              </>
            )}

            {(contactsData.current_user_role === 'MEMBER' || contactsData.current_user_role === 'TREASURER') && (
              <>
                {contactsData.contacts?.length > 1 ? (
                  <>
                    <label className="equb-chat-selector-label">Group Organizer:</label>
                    <select
                      className="equb-chat-select"
                      value={selectedRecipientId}
                      onChange={(e) => handleSelectRecipient(e.target.value)}
                    >
                      {contactsData.contacts.map(c => (
                        <option key={c.id} value={c.id}>
                          👤 {c.full_name} ({c.group_name}) {c.unread_count > 0 ? `(${c.unread_count} new)` : ''}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <div className="equb-chat-single-org">
                    <Users size={14} />
                    <span>Organizer: <strong>{activeRecipient?.full_name || 'Group Organizer'}</strong></span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Active Partner Info Strip */}
          {activeRecipient && (
            <div className="equb-chat-partner-strip">
              <span className="equb-chat-partner-name">
                {activeRecipient.full_name}
              </span>
              <span className="equb-chat-partner-role-tag">
                {activeRecipient.role_label || activeRecipient.role}
              </span>
            </div>
          )}

          {/* Super Admin Direct Social Media Links */}
          {contactsData.current_user_role !== 'SUPER_ADMIN' && socialLinks.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.4rem 0.75rem',
                background: 'rgba(16, 185, 129, 0.08)',
                borderBottom: '1px solid rgba(16, 185, 129, 0.18)',
                flexWrap: 'wrap'
              }}
            >
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#059669' }}>
                Message Super Admin:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                {socialLinks.map((item) => (
                  <a
                    key={item.id}
                    href={item.resolved_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Chat with Super Admin on ${item.name}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '9999px',
                      textDecoration: 'none'
                    }}
                  >
                    <SocialMediaIconBadge
                      platform={item.platform}
                      brandColor={item.brand_color}
                      iconKey={item.icon_key}
                      iconImage={item.icon_image}
                      size={24}
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Pinned Message Banner */}
          {latestPinnedMsg && (
            <div className="equb-chat-pinned-bar">
              <button
                type="button"
                className="equb-chat-pinned-jump"
                onClick={() => scrollToMessage(latestPinnedMsg.id)}
                title="Jump to pinned message"
              >
                <Pin size={13} />
                <div className="equb-chat-pinned-text-wrap">
                  <span className="equb-chat-pinned-label">
                    Pinned Message{pinnedMessages.length > 1 ? ` (${pinnedMessages.length})` : ''}
                  </span>
                  <span className="equb-chat-pinned-preview">{latestPinnedMsg.message}</span>
                </div>
              </button>
              <button
                type="button"
                className="equb-chat-pinned-unpin"
                onClick={() => handleTogglePin(latestPinnedMsg, false)}
                title="Unpin message"
                aria-label="Unpin message"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* Multi-select Action Bar */}
          {isSelectMode && (
            <div className="equb-chat-select-bar">
              <span className="equb-chat-select-count">{selectedMsgIds.length} selected</span>
              <div className="equb-chat-select-actions">
                {selectedMsgIds.length === 1 && (
                  <button
                    type="button"
                    className="equb-select-action-btn"
                    onClick={() => {
                      const target = messages.find(m => m.id === selectedMsgIds[0]);
                      exitSelectMode();
                      if (target) openForwardModal(target);
                    }}
                  >
                    <Forward size={13} /> Forward
                  </button>
                )}
                <button
                  type="button"
                  className="equb-select-action-btn"
                  disabled={selectedMsgIds.length === 0}
                  onClick={handleCopySelected}
                >
                  <Copy size={13} /> Copy
                </button>
                <button
                  type="button"
                  className="equb-select-action-btn danger"
                  disabled={selectedMsgIds.length === 0}
                  onClick={() => openDeleteDialog(messages.filter(m => selectedMsgIds.includes(m.id)))}
                >
                  <Trash2 size={13} /> Delete
                </button>
                <button
                  type="button"
                  className="equb-select-action-btn"
                  onClick={exitSelectMode}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Toast feedback */}
          {statusToast && (
            <div className="equb-chat-toast">{statusToast}</div>
          )}

          {/* Messages Area */}
          <div className="equb-chat-messages" ref={messagesContainerRef}>
            {chatError && (
              <div className="equb-chat-error-banner">
                <span>{chatError}</span>
                <button type="button" onClick={() => setChatError('')} aria-label="Dismiss error">
                  <X size={13} />
                </button>
              </div>
            )}

            {loadingMessages && messages.length === 0 && (
              <div className="equb-chat-empty-state">Loading messages...</div>
            )}

            {!loadingMessages && messages.length === 0 && (
              <div className="equb-chat-empty-state">
                <MessageSquare size={32} />
                <p>No messages yet.</p>
                <span style={{ fontSize: '0.75rem' }}>Start the conversation below!</span>
              </div>
            )}

            {messages.map((msg) => {
              const isSent = String(msg.sender) === String(currentUser?.id) || msg.sender_email === currentUser?.email;
              const formattedTime = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const seenTitle = msg.is_read
                ? (msg.read_at ? `Seen at ${new Date(msg.read_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Seen')
                : 'Sent';
              const isSelected = selectedMsgIds.includes(msg.id);

              return (
                <div
                  key={msg.id}
                  ref={(el) => { if (el) messageRefs.current[msg.id] = el; }}
                  className={`equb-message-row ${isSent ? 'sent' : 'received'} ${highlightedMsgId === msg.id ? 'highlighted' : ''} ${isSelected ? 'selected-row' : ''}`}
                  onContextMenu={(e) => handleMessageContextMenu(e, msg)}
                  onClick={() => {
                    if (isSelectMode) {
                      toggleMessageSelection(msg.id);
                    }
                  }}
                >
                  <div className="equb-message-content-wrap">
                    {isSelectMode && (
                      <button
                        type="button"
                        className={`equb-msg-select-check ${isSelected ? 'checked' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMessageSelection(msg.id);
                        }}
                        aria-label={isSelected ? 'Unselect message' : 'Select message'}
                      >
                        <CheckCircle2 size={16} />
                      </button>
                    )}
                    <div
                      className="equb-message-bubble"
                    >
                      {/* Forwarded Header */}
                      {msg.is_forwarded && (
                        <div className="equb-msg-forwarded-tag">
                          <Forward size={11} />
                          <span>Forwarded from {msg.forwarded_from_name || 'User'}</span>
                        </div>
                      )}

                      {/* Replied Quote Box */}
                      {msg.reply_to_preview && (
                        <button
                          type="button"
                          className="equb-msg-reply-quote"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToMessage(msg.reply_to_preview.id);
                          }}
                          title="Jump to original message"
                        >
                          <span className="equb-msg-reply-author">{msg.reply_to_preview.sender_name}</span>
                          <span className="equb-msg-reply-text">{msg.reply_to_preview.message}</span>
                        </button>
                      )}

                      {/* Message Text */}
                      <div className="equb-msg-text">{msg.message}</div>
                    </div>
                  </div>

                  {/* Meta line: Pin icon, Sender, Time, Edited tag, Single/Double Check */}
                  <div className="equb-message-meta">
                    {msg.is_pinned && (
                      <span className="equb-msg-pinned-tag" title="Pinned message">
                        <Pin size={10} />
                      </span>
                    )}
                    {!isSent && <span>{msg.sender_name || 'Sender'} • </span>}
                    <span>{formattedTime}</span>
                    {msg.is_edited && <span className="equb-msg-edited-badge">edited</span>}
                    {isSent && (
                      <span
                        className={`equb-msg-receipt ${msg.is_read ? 'seen' : 'sent'}`}
                        title={seenTitle}
                      >
                        {msg.is_read ? <CheckCheck size={14} /> : <Check size={13} />}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Reply / Edit Context Banner above Input */}
          {(editingMessage || replyingTo) && (
            <div className="equb-chat-composer-banner">
              <div className="equb-composer-banner-icon">
                {editingMessage ? <Pencil size={14} /> : <Reply size={14} />}
              </div>
              <div className="equb-composer-banner-body">
                <div className="equb-composer-banner-title">
                  {editingMessage
                    ? 'Edit Message'
                    : `Reply to ${replyingTo.sender_name || 'Message'}`}
                </div>
                <div className="equb-composer-banner-preview">
                  {editingMessage ? editingMessage.message : replyingTo.message}
                </div>
              </div>
              <button
                type="button"
                className="equb-composer-banner-close"
                onClick={cancelComposerMode}
                title="Cancel"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Input Bar */}
          <form className="equb-chat-input-bar" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="equb-chat-input"
              placeholder={
                editingMessage
                  ? 'Edit your message...'
                  : (selectedRecipientId ? 'Type a message...' : 'Select recipient to chat')
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleInputKeyDown}
              disabled={!selectedRecipientId || sending}
            />
            <button
              type="submit"
              className="equb-chat-send-btn"
              disabled={!selectedRecipientId || !inputText.trim() || sending}
              title={editingMessage ? 'Save edit' : 'Send message'}
            >
              {editingMessage ? <Check size={16} /> : <Send size={15} />}
            </button>
          </form>

          {/* Forward Message Overlay Modal */}
          {forwardingMessage && (
            <div className="equb-forward-overlay" role="dialog" aria-modal="true" aria-label="Forward message">
              <div className="equb-forward-modal">
                <div className="equb-forward-header">
                  <h5>Forward Message</h5>
                  <button
                    type="button"
                    className="equb-forward-close"
                    onClick={() => setForwardingMessage(null)}
                    aria-label="Close forward modal"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="equb-forward-preview">
                  <span className="equb-forward-preview-label">
                    From {forwardingMessage.forwarded_from_name || forwardingMessage.sender_name || 'User'}:
                  </span>
                  <p>{forwardingMessage.message}</p>
                </div>

                <div className="equb-forward-search-wrap">
                  <Search size={14} />
                  <input
                    type="text"
                    className="equb-forward-search"
                    placeholder="Search allowed contacts..."
                    value={forwardSearch}
                    onChange={(e) => setForwardSearch(e.target.value)}
                  />
                </div>

                <div className="equb-forward-list">
                  {forwardableContacts.length === 0 ? (
                    <div className="equb-forward-empty">No matching contacts available.</div>
                  ) : (
                    forwardableContacts.map(contact => {
                      const isChecked = forwardSelectedIds.includes(contact.id);
                      return (
                        <label
                          key={contact.id}
                          className={`equb-forward-contact ${isChecked ? 'selected' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleForwardRecipient(contact.id)}
                          />
                          <div className="equb-forward-contact-info">
                            <span className="equb-forward-contact-name">{contact.full_name}</span>
                            <span className="equb-forward-contact-meta">
                              {contact.role_label} {contact.group_name ? `• ${contact.group_name}` : ''}
                            </span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>

                <div className="equb-forward-footer">
                  <button
                    type="button"
                    className="equb-forward-btn cancel"
                    onClick={() => setForwardingMessage(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="equb-forward-btn send"
                    disabled={forwardSelectedIds.length === 0 || forwarding}
                    onClick={handleConfirmForward}
                  >
                    <Forward size={14} />
                    <span>
                      {forwarding
                        ? 'Forwarding...'
                        : `Forward${forwardSelectedIds.length > 0 ? ` (${forwardSelectedIds.length})` : ''}`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Telegram Right-Click Context Menu */}
          {contextMenu && (
            <div
              className="equb-context-menu"
              style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
              role="menu"
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="equb-context-item" onClick={() => startReply(contextMenu.msg)}>
                <Reply size={15} />
                <span>Reply</span>
              </button>
              <button type="button" className="equb-context-item" onClick={() => handleTogglePin(contextMenu.msg)}>
                {contextMenu.msg.is_pinned ? <PinOff size={15} /> : <Pin size={15} />}
                <span>{contextMenu.msg.is_pinned ? 'Unpin' : 'Pin'}</span>
              </button>
              {(String(contextMenu.msg.sender) === String(currentUser?.id) || contextMenu.msg.sender_email === currentUser?.email) &&
                !contextMenu.msg.is_forwarded && (
                <button type="button" className="equb-context-item" onClick={() => startEdit(contextMenu.msg)}>
                  <Pencil size={15} />
                  <span>Edit</span>
                </button>
              )}
              <button type="button" className="equb-context-item" onClick={() => handleCopy(contextMenu.msg)}>
                <Copy size={15} />
                <span>Copy Text</span>
              </button>
              <button type="button" className="equb-context-item" onClick={() => openForwardModal(contextMenu.msg)}>
                <Forward size={15} />
                <span>Forward</span>
              </button>
              <button type="button" className="equb-context-item danger" onClick={() => openDeleteDialog(contextMenu.msg)}>
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
              <button type="button" className="equb-context-item" onClick={() => handleEnterSelectMode(contextMenu.msg)}>
                <CheckCircle2 size={15} />
                <span>Select</span>
              </button>
            </div>
          )}

          {/* Telegram-Style Delete Confirmation Dialog */}
          {deleteDialog && (
            <div
              className="equb-delete-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="Delete confirmation"
              onClick={() => !deletingMessages && setDeleteDialog(null)}
            >
              <div className="equb-tg-delete-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="equb-tg-delete-title">
                  {deleteDialog.messageIds.length > 1
                    ? `Do you want to delete ${deleteDialog.messageIds.length} messages?`
                    : 'Do you want to delete this message?'}
                </div>

                {deleteDialog.hasSenderOwned && (
                  <label className="equb-tg-delete-checkbox">
                    <input
                      type="checkbox"
                      checked={deleteForRecipient}
                      onChange={(e) => setDeleteForRecipient(e.target.checked)}
                    />
                    <span>
                      Also delete for {activeRecipient?.full_name || 'recipient'}
                    </span>
                  </label>
                )}

                <label className="equb-tg-delete-checkbox">
                  <input
                    type="checkbox"
                    checked={rememberDeleteChoice}
                    onChange={(e) => setRememberDeleteChoice(e.target.checked)}
                  />
                  <span>Remember this choice</span>
                </label>

                <div className="equb-tg-delete-actions">
                  <button
                    type="button"
                    className="equb-tg-delete-btn cancel"
                    disabled={deletingMessages}
                    onClick={() => setDeleteDialog(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="equb-tg-delete-btn delete"
                    disabled={deletingMessages}
                    onClick={handleConfirmDeleteDialog}
                  >
                    {deletingMessages ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
export default ChatWidget;
