import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AuthContext } from '../AuthContext';
import { connectSocket, disconnectSocket, socket } from '../services/socket';
import { getEventMessages, sendEventMessage } from '../services/api';

const ChatScreen = ({ route, navigation }) => {
  const { eventId, eventTitle } = route.params || {};
  const { user, isBackendActive } = useContext(AuthContext);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const listRef = useRef(null);

  const authorId = user?._id;

  const title = useMemo(() => eventTitle || 'Event Chat', [eventTitle]);

  const loadMessages = async () => {
    if (!eventId) return;
    try {
      const data = await getEventMessages(eventId);
      setMessages(Array.isArray(data) ? data : []);
      setTimeout(() => listRef.current?.scrollToEnd?.({ animated: false }), 50);
    } catch (e) {
      console.log('loadMessages error:', e?.response?.data || e.message);
      setMessages([]);
    }
  };

  useEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  useEffect(() => {
    if (!isBackendActive) return; // tu app ya bloquea chat offline desde EventDetailsModal

    loadMessages();

    connectSocket(eventId);

    const onIncoming = (msg) => {
      // evita duplicar si ya existe
      setMessages((prev) => {
        const exists = prev.some((m) => String(m._id) === String(msg._id));
        return exists ? prev : [...prev, msg];
      });
      setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 50);
    };

    socket.on('messageReceived', onIncoming);

    return () => {
      socket.off('messageReceived', onIncoming);
      disconnectSocket(eventId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, isBackendActive]);

  const handleSend = async () => {
    const clean = text.trim();
    if (!clean) return;
    if (!eventId || !authorId) return;

    try {
      setText('');

      const res = await sendEventMessage({ eventId, author: authorId, text: clean });

      // Si por alguna razón el socket no llega, lo agregamos con el response
      const saved = res?.messageData;
      if (saved?._id) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m._id) === String(saved._id));
          return exists ? prev : [...prev, saved];
        });
        setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 50);
      }
    } catch (e) {
      console.log('send error:', e?.response?.data || e.message);
    }
  };

  const renderItem = ({ item }) => {
    const mine = String(item?.author?._id || item?.author) === String(authorId);
    const name = item?.author?.name || item?.author?.email || 'User';

    return (
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
        {!mine && <Text style={styles.meta}>{name}</Text>}
        <Text style={styles.msg}>{item?.text}</Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{title}</Text>
        <Text style={styles.headerSub}>Room: {eventId}</Text>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item, idx) => String(item?._id || idx)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 14, paddingBottom: 90 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd?.({ animated: true })}
      />

      <View style={styles.inputBar}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a message…"
          placeholderTextColor="#8D8CCF"
          style={styles.input}
          multiline
        />
        <Pressable onPress={handleSend} style={styles.sendBtn}>
          <Ionicons name="send" size={18} color="#0B0B10" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0B0B10' },
  header: { paddingTop: 10, paddingHorizontal: 14, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  headerTitle: { color: '#F3F2FF', fontSize: 16, fontFamily: 'SpaceMono-Bold' },
  headerSub: { color: '#AEB0D9', marginTop: 2, fontSize: 11, fontFamily: 'Roboto-Regular' },

  bubble: { maxWidth: '80%', padding: 10, borderRadius: 14, marginBottom: 10, borderWidth: 1 },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: 'rgba(237,235,255,0.95)', borderColor: 'rgba(237,235,255,0.25)' },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: 'rgba(137,145,250,0.12)', borderColor: 'rgba(137,145,250,0.22)' },
  meta: { color: '#C9C8FF', fontSize: 11, marginBottom: 4, fontFamily: 'Roboto-Medium' },
  msg: { color: '#0B0B10', fontSize: 13, fontFamily: 'Roboto-Regular' },

  inputBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', gap: 10, padding: 12,
    backgroundColor: 'rgba(18,18,26,0.96)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120,
    color: '#F3F2FF',
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderWidth: 1, borderColor: 'rgba(137,145,250,0.18)',
    fontSize: 13, fontFamily: 'Roboto-Regular',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EDEBFF',
  },
});
