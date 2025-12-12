// screens/CreateEventModal.js
import React, { useContext, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { format } from 'date-fns';
import { AuthContext } from '../AuthContext';
import { createEvent } from '../services/api';
import { insertEvent } from '../database/db';

const CreateEventModal = ({ visible, onClose, onEventCreated }) => {
  const { user, isBackendActive } = useContext(AuthContext);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(new Date()); // Date object
  const [eventTime, setEventTime] = useState(''); // "HH:mm"
  const [location, setLocation] = useState('PellasRoom');
  const [customLocation, setCustomLocation] = useState('');

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setEventDate(new Date());
    setEventTime('');
    setLocation('PellasRoom');
    setCustomLocation('');
  };

  const handleCreateEvent = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Title is required');
      return;
    }

    if (!eventTime.trim()) {
      Alert.alert('Error', 'Time is required (HH:mm)');
      return;
    }

    const isoDate =
      eventDate instanceof Date ? eventDate.toISOString() : new Date().toISOString();

    const baseEvent = {
      title: title.trim(),
      description: description.trim(),
      event_date: isoDate,
      event_time: eventTime.trim(),
      location: location.trim(),
      custom_location: customLocation.trim() || null,
    };

    let backendEvent = null;

    // 1. Intentar crear en backend si está activo
    if (isBackendActive) {
      try {
        console.log('📤 Sending eventData to backend:', baseEvent);
        backendEvent = await createEvent(baseEvent);
      } catch (error) {
        console.log('❌ Error creating event (raw):', error);
        console.log('error.message:', error.message);
        console.log('error.code:', error.code);
        console.log(
          'error.response.status:',
          error.response && error.response.status
        );
        console.log(
          'error.response.data:',
          error.response && error.response.data
        );
      }
    } else {
      console.log('⚠️ Backend is not active, skipping remote create.');
    }

    // 2. Construir evento final para SQLite
    const finalEvent = backendEvent
      ? {
          // shape devuelto por backend
          event_id: backendEvent._id,
          title: backendEvent.title,
          description: backendEvent.description,
          event_date: backendEvent.event_date,
          event_time: backendEvent.event_time,
          location: backendEvent.location,
          custom_location: backendEvent.custom_location,
          user: backendEvent.user?._id || user?.user_id,
          attendees: backendEvent.attendees || [],
          images: backendEvent.images || [],
          files: backendEvent.files || [],
        }
      : {
          // evento solo local
          event_id: Date.now().toString(), // id local
          title: baseEvent.title,
          description: baseEvent.description,
          event_date: baseEvent.event_date,
          event_time: baseEvent.event_time,
          location: baseEvent.location,
          custom_location: baseEvent.custom_location,
          user: user?.user_id,
          attendees: [], // empiezan sin participantes
          images: [],
          files: [],
        };

    // 3. Guardar en SQLite para que EventsScreen lo vea
    try {
      console.log('💾 Inserting event into local SQLite:', finalEvent);
      await insertEvent(finalEvent);
    } catch (dbError) {
      console.log('❌ Error inserting event in SQLite:', dbError);
      Alert.alert(
        'Error',
        'Could not save the event locally. Please try again.'
      );
      return;
    }

    // 4. Refrescar lista + cerrar modal
    resetForm();
    onEventCreated && (await onEventCreated());
    onClose && onClose();
  };

  const formattedDate = format(eventDate, 'MM-dd-yyyy');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalBackground}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Create Event</Text>
            <TouchableOpacity onPress={onClose}>
              <AntDesign name="close" size={22} color="#f28500" />
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              placeholder="Event title"
              placeholderTextColor="#8991fa"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="Event description"
              placeholderTextColor="#8991fa"
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <Text style={styles.label}>Date</Text>
            {/* Simple: mostramos la fecha actual, podrías conectar tu DateTimePicker aquí */}
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyText}>{formattedDate}</Text>
            </View>

            <Text style={styles.label}>Time (HH:mm)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 14:30"
              placeholderTextColor="#8991fa"
              value={eventTime}
              onChangeText={setEventTime}
            />

            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              placeholder="PellasRoom, Other, etc."
              placeholderTextColor="#8991fa"
              value={location}
              onChangeText={setLocation}
            />

            <Text style={styles.label}>Custom Location (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="If location is 'Other'"
              placeholderTextColor="#8991fa"
              value={customLocation}
              onChangeText={setCustomLocation}
            />
          </View>

          {/* Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => {
                resetForm();
                onClose && onClose();
              }}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.saveButton]}
              onPress={handleCreateEvent}
            >
              <Text style={styles.buttonText}>Create</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContainer: {
    width: '92%',
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#3c49f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontFamily: 'SpaceMono-Bold',
    color: '#e5e5e5',
    letterSpacing: 0.5,
  },
  form: {
    marginTop: 4,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#8991fa',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#8991fa',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#e5e5e5',
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  multilineInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  readonlyBox: {
    borderWidth: 1,
    borderColor: '#8991fa',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#2b2b2b',
  },
  readonlyText: {
    color: '#e5e5e5',
    fontFamily: 'Helvetica',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  cancelButton: {
    backgroundColor: '#555',
  },
  saveButton: {
    backgroundColor: '#3c49f6',
  },
  buttonText: {
    color: '#ffffff',
    fontFamily: 'Roboto-Medium',
    fontSize: 14,
  },
});

export default CreateEventModal;
