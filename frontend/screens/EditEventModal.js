import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useForm, Controller } from 'react-hook-form';
import { format } from 'date-fns';

import api from '../services/api';
import { updateEventLocal } from '../database/db';
import { AuthContext } from '../AuthContext';
import { scheduleLocalNotification } from '../services/notifications';

const EditEventModal = ({
  visible,
  onClose,
  eventId,
  userId,
  title,
  description,
  startDate,
  endDate,
  onSave,
}) => {
  const { isBackendActive } = useContext(AuthContext);

  // schedule state (date + time)
  const [start, setStart] = useState(startDate ? new Date(startDate) : new Date());
  const [end, setEnd] = useState(endDate ? new Date(endDate) : new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: title || '',
      description: description || '',
    },
  });

  useEffect(() => {
    if (visible) {
      setValue('title', title || '');
      setValue('description', description || '');
      setStart(startDate ? new Date(startDate) : new Date());
      setEnd(endDate ? new Date(endDate) : new Date());
    }
  }, [visible, eventId, userId, title, description, startDate, endDate, setValue]);

  const onFormSubmit = async (data) => {
    try {
      if (!eventId) {
        throw new Error('Event ID is missing.');
      }

      // basic validation: end after start
      if (end.getTime() < start.getTime()) {
        alert('End date/time must be after the start date/time.');
        return;
      }

      // payload matches what you were already sending
      const payload = {
        title: data.title.trim(),
        description: data.description.trim(),
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      };

      if (isBackendActive) {
        const response = await api.put(`/events/${eventId}`, payload);
        await scheduleLocalNotification(
          'The event has been updated! ✨',
          'Check out the new information now!'
        );
        console.log('Event updated successfully in backend:', response.data);
      }

      // keep same signature you already use in db helper
      await updateEventLocal(
        eventId,
        payload.title,
        payload.description,
        payload.start_date,
        payload.end_date
      );
      console.log('Event updated locally with event ID:', eventId);

      onSave && onSave();
      onClose();
    } catch (error) {
      console.log('Error updating event:', error);
    }
  };

  const formattedStart = format(start, "EEE, MMM d · HH:mm");
  const formattedEnd = format(end, "EEE, MMM d · HH:mm");

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.headerBadge}>SC Hub · Event</Text>
          <Text style={styles.title}>Edit event details</Text>
          <Text style={styles.subtitle}>
            Update the key info attendees will see on the event card.
          </Text>

          {/* CORE DETAILS */}
          <Text style={styles.sectionLabel}>Core details</Text>

          {/* Title */}
          <Text style={styles.fieldLabel}>Title</Text>
          <Controller
            control={control}
            name="title"
            rules={{ required: 'Title is required' }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={[styles.input, errors.title && styles.inputError]}
                placeholder="Enter event title"
                placeholderTextColor="#6f6f8f"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.title && <Text style={styles.errorText}>{errors.title.message}</Text>}

          {/* Description */}
          <Text style={styles.fieldLabel}>Description</Text>
          <Controller
            control={control}
            name="description"
            rules={{ required: 'Description is required' }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={[styles.input, styles.multilineInput, errors.description && styles.inputError]}
                placeholder="Give a short overview of the event..."
                placeholderTextColor="#6f6f8f"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.description && (
            <Text style={styles.errorText}>{errors.description.message}</Text>
          )}

          {/* SCHEDULE */}
          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Schedule</Text>

          {/* Start */}
          <Text style={styles.fieldLabel}>Starts</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowStartPicker(true)}
            activeOpacity={0.9}
          >
            <Text style={styles.dateText}>{formattedStart}</Text>
          </TouchableOpacity>
          {showStartPicker && (
            <DateTimePicker
              value={start}
              mode="datetime"
              display="default"
              onChange={(event, selectedDate) => {
                setShowStartPicker(false);
                if (selectedDate) setStart(selectedDate);
              }}
            />
          )}

          {/* End */}
          <Text style={styles.fieldLabel}>Ends</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowEndPicker(true)}
            activeOpacity={0.9}
          >
            <Text style={styles.dateText}>{formattedEnd}</Text>
          </TouchableOpacity>
          {showEndPicker && (
            <DateTimePicker
              value={end}
              mode="datetime"
              display="default"
              onChange={(event, selectedDate) => {
                setShowEndPicker(false);
                if (selectedDate) setEnd(selectedDate);
              }}
            />
          )}

          <Text style={styles.infoText}>
            Attendees will see this schedule on the event card and in the event details screen.
          </Text>

          {/* ACTIONS */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSubmit(onFormSubmit)}
            >
              <Text style={styles.saveText}>
                {isBackendActive ? 'Save changes' : 'Save (offline)'}
              </Text>
            </TouchableOpacity>
          </View>

          {!isBackendActive && (
            <Text style={styles.offlineHint}>
              You are in offline mode. Changes will be stored locally and synced when online.
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '92%',
    borderRadius: 18,
    padding: 18,
    backgroundColor: '#111111',
    borderWidth: 1,
    borderColor: '#3c49f6',
  },
  headerBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#1a1a2f',
    color: '#8991fa',
    fontSize: 11,
    fontFamily: 'Roboto-Medium',
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    color: '#f2f2f2',
    fontFamily: 'SpaceMono-Bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#a0a0b8',
    fontFamily: 'Roboto-Regular',
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 12,
    color: '#7a7af5',
    fontFamily: 'Roboto-Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#dcdcf6',
    fontFamily: 'Roboto-Medium',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#2a2a3f',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: '#1a1a28',
    color: '#f2f2f2',
    fontFamily: 'Roboto-Regular',
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 80,
  },
  inputError: {
    borderColor: '#f25c5c',
  },
  errorText: {
    color: '#f25c5c',
    fontSize: 11,
    marginBottom: 6,
    fontFamily: 'Roboto-Regular',
  },
  dateButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a3f',
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: '#181828',
  },
  dateText: {
    color: '#f2f2f2',
    fontFamily: 'Roboto-Regular',
    fontSize: 14,
  },
  infoText: {
    fontSize: 11,
    color: '#8888af',
    fontFamily: 'Roboto-Regular',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  cancelButton: {
    flex: 1,
    marginRight: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a3a4f',
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveButton: {
    flex: 1,
    marginLeft: 6,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f28500',
  },
  cancelText: {
    color: '#d0d0e0',
    fontFamily: 'Roboto-Medium',
    fontSize: 14,
  },
  saveText: {
    color: '#ffffff',
    fontFamily: 'Roboto-Medium',
    fontSize: 14,
  },
  offlineHint: {
    marginTop: 10,
    fontSize: 11,
    color: '#c9a86a',
    fontFamily: 'Roboto-Regular',
    textAlign: 'center',
  },
});

export default EditEventModal;
