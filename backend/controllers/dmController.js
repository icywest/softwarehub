import Conversation from '../models/Conversation.js';
import DirectMessage from '../models/DirectMessage.js';

const isSoftwareClub = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith('@softwareclub.co');

// -------------------- DM --------------------
export const getOrCreateDMConversation = async (req, res) => {
  try {
    const me = req.user.user_id;
    const { otherUserId } = req.body;
    if (!otherUserId) return res.status(400).json({ error: 'otherUserId required' });

    let convo = await Conversation.findOne({
      kind: 'dm',
      participants: { $all: [me, otherUserId] },
      $expr: { $eq: [{ $size: '$participants' }, 2] },
    });

    if (!convo) {
      convo = await Conversation.create({
        kind: 'dm',
        participants: [me, otherUserId],
      });
    }

    res.json(convo);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};

export const listMyDMConversations = async (req, res) => {
  try {
    const me = req.user.user_id;

    const convos = await Conversation.find({ kind: 'dm', participants: me })
      .sort({ lastMessageAt: -1 })
      .populate('participants', 'name email');

    res.json(convos);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};

// -------------------- EVENT SUPPORT --------------------
export const getOrCreateEventSupportConversation = async (req, res) => {
  try {
    const me = req.user.user_id;
    const { eventId } = req.body;
    if (!eventId) return res.status(400).json({ error: 'eventId required' });

    let convo = await Conversation.findOne({
      kind: 'event_support',
      event: eventId,
      requester: me,
    });

    if (!convo) {
      convo = await Conversation.create({
        kind: 'event_support',
        event: eventId,
        requester: me,
      });
    }

    res.json(convo);
  } catch (e) {
    // unique index might throw if race condition; fetch again
    if (e?.code === 11000) {
      const me = req.user.user_id;
      const { eventId } = req.body;
      const convo = await Conversation.findOne({
        kind: 'event_support',
        event: eventId,
        requester: me,
      });
      return res.json(convo);
    }

    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};

// Club members see all support threads
export const listEventSupportInbox = async (req, res) => {
  try {
    if (!isSoftwareClub(req.user.email)) {
      return res.status(403).json({ error: 'Only @softwareclub.co can access support inbox' });
    }

    const convos = await Conversation.find({ kind: 'event_support' })
      .sort({ lastMessageAt: -1 })
      .populate('requester', 'name email')
      .populate('event', 'title event_date');

    res.json(convos);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};

// -------------------- MESSAGES (shared) --------------------
export const getConversationMessages = async (req, res) => {
  try {
    const me = req.user.user_id;
    const { conversationId } = req.params;

    const convo = await Conversation.findById(conversationId);
    if (!convo) return res.status(404).json({ error: 'Conversation not found' });

    const canRead =
      convo.kind === 'dm'
        ? convo.participants.some((id) => String(id) === String(me))
        : (String(convo.requester) === String(me) || isSoftwareClub(req.user.email));

    if (!canRead) return res.status(403).json({ error: 'Not allowed' });

    const msgs = await DirectMessage.find({ conversation: conversationId })
      .sort({ createdAt: 1 })
      .populate('author', 'name email');

    res.json(msgs);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};

export const sendConversationMessage = async (req, res) => {
  try {
    const me = req.user.user_id;
    const { conversationId, text } = req.body;

    if (!conversationId || !text?.trim()) {
      return res.status(400).json({ error: 'conversationId + text required' });
    }

    const convo = await Conversation.findById(conversationId);
    if (!convo) return res.status(404).json({ error: 'Conversation not found' });

    const canSend =
      convo.kind === 'dm'
        ? convo.participants.some((id) => String(id) === String(me))
        : (String(convo.requester) === String(me) || isSoftwareClub(req.user.email));

    if (!canSend) return res.status(403).json({ error: 'Not allowed' });

    const msg = await DirectMessage.create({
      conversation: conversationId,
      author: me,
      text: text.trim(),
    });

    await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });

    const populated = await DirectMessage.findById(msg._id).populate('author', 'name email');

    // realtime -> one room per conversation (works for dm + event_support)
    const io = req.app.get('io');
    io?.to(`dm:${conversationId}`).emit('dmMessageReceived', populated);

    res.json(populated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
};
