import React, { useEffect, useState, useRef, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { socket, connectSocket, disconnectSocket } from '../services/socket';
import { fetchEventMessages, sendEventMessage } from '../services/api';
import { AuthContext } from '../AuthContext';

const ChatScreen = ({ route }) => {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollViewRef = useRef(null);

  const eventId = route?.params?.eventId;
  const eventTitle = route?.params?.eventTitle || 'Event Chat';

  const userId = user?.user_id;

  useEffect(() => {
    // Si no hay evento seleccionado, no conectamos nada
    if (!eventId || !userId) return;

    // Conectar socket para este evento
    connectSocket(eventId);

    const loadMessages = async () => {
      try {
        const data = await fetchEventMessages(eventId);
        setMessages(data);
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      } catch (error) {
        console.error('Error loading messages:', error);
      }
    };

    loadMessages();

    socket.on('messageReceived', (message) => {
      if (message) {
        setMessages((prevMessages) => [...prevMessages, message]);
        scrollViewRef.current?.scrollToEnd({ animated: true });
      } else {
        console.log('Wrong message properties:', message);
      }
    });


    return () => {
      disconnectSocket(eventId);
      socket.off('messageReceived');
    };
  }, [eventId, userId]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !eventId || !userId) return;

    const messageData = {
      eventId: eventId,
      author: userId,
      text: newMessage,
    };

    try {
      await sendEventMessage(messageData);

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };


  // Si el usuario abre la pestaña Chat sin venir de un evento
  if (!eventId) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Event Chat</Text>
        <Text style={styles.emptyText}>
          Select an event from the Events tab and tap "Chat" to start a conversation.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      {/* Header simple con el título del evento */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>Event Chat</Text>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {eventTitle}
        </Text>
        <View style={styles.headerRight}>
        <Ionicons name="chatbubbles-outline" size={20} color="#f28500" />
        </View>
      </View>

      {/* Mensajes */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={{ paddingBottom: 16 }}
      >
        {messages.map((msg, index) => {
          const isMine =
            msg.author?._id === userId || msg.author === userId;

          return (
            <View
              key={index}
              style={[
                styles.messageBubble,
                isMine ? styles.myMessage : styles.theirMessage,
              ]}
            >
              <Text style={styles.messageAuthor}>
                {isMine ? 'You' : msg.author?.name || 'User'}
              </Text>
              <Text style={styles.messageText}>{msg.text}</Text>
              <Text style={styles.messageTimestamp}>
                {new Date(msg.timestamp).toLocaleString()}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message"
          placeholderTextColor="gray"
          value={newMessage}
          onChangeText={setNewMessage}
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSendMessage}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingTop: 40,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'SpaceMono-Bold',
    color: '#e5e5e5',
    flex: 1,
  },
  headerRight: {
    marginLeft: 8,
  },
  messagesContainer: {
    flex: 1,
    marginBottom: 10,
  },
  messageBubble: {
    padding: 10,
    marginBottom: 10,
    borderRadius: 8,
    maxWidth: '80%',
  },
  myMessage: {
    backgroundColor: '#3c49f6',
    alignSelf: 'flex-end',
  },
  theirMessage: {
    backgroundColor: '#374151',
    alignSelf: 'flex-start',
  },
  messageAuthor: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#e5e5e5',
  },
  messageText: {
    fontSize: 14,
    color: '#f9fafb',
  },
  messageTimestamp: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#4b5563',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: '#e5e5e5',
    backgroundColor: '#111827',
  },
  sendButton: {
    marginLeft: 8,
    backgroundColor: '#f28500',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sendButtonText: {
    color: '#111827',
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 22,
    color: '#e5e5e5',
    marginBottom: 8,
    fontFamily: 'SpaceMono-Bold',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
});

export default ChatScreen;
