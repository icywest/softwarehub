import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import DateTimePicker from '@react-native-community/datetimepicker';

import { AuthContext } from '../AuthContext';
import { createEvent } from '../services/api';
import { insertEvent } from '../database/db';

const LOCATION_OPTIONS = [
  'PellasRoom',
  'NewAuditorium',
  'PoolArea',
  'SB116',
  'LibraryRoom',
  'REC',
  'Other',
];

const EventForm = ({ onEventCreated, onCancel }) => {
  const { user } = useContext(AuthContext);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      description: '',
      location: 'PellasRoom',
      custom_location: '',
    },
  });

  const [eventDate, setEventDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [eventTime, setEventTime] = useState(
    `${String(new Date().getHours()).padStart(2, '0')}:${String(
      new Date().getMinutes()
    ).padStart(2, '0')}`
  );

  const [showTimePicker, setShowTimePicker] = useState(false);

  const onSubmit = async (data) => {
    if (!user) {
      console.log('❌ User is not logged in.');
      return;
    }

    try {
      const isoDate = new Date(eventDate);
      const [hours, minutes] = eventTime.split(':');
      isoDate.setHours(Number(hours), Number(minutes), 0, 0);

      const eventData = {
        title: data.title.trim(),
        description: data.description.trim(),
        event_date: isoDate.toISOString(),
        event_time: eventTime,
        location: data.location,
        custom_location:
          data.location === 'Other' && data.custom_location.trim()
            ? data.custom_location.trim()
            : null,
      };

      console.log('📤 Sending eventData to backend:', eventData);
      const createdEvent = await createEvent(eventData);
      console.log('✅ Event created in backend (raw):', createdEvent);

      const eventToInsert = {
        event_id: createdEvent._id,
        ...createdEvent,
      };
      await insertEvent(eventToInsert);
      console.log('💾 Event created locally');

      if (onEventCreated) {
        onEventCreated();
      }
      reset();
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
  };

  return (
    <View style={styles.container}>
      {/* Title */}
      <Text style={styles.label}>Event Title</Text>
      <Controller
        control={control}
        name="title"
        rules={{ required: 'Title is required' }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[styles.input, errors.title && styles.inputError]}
            placeholder="Enter event title"
            placeholderTextColor="#94A3B8"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.title && <Text style={styles.error}>{errors.title.message}</Text>}

      {/* Description */}
      <Text style={styles.label}>Event Description</Text>
      <Controller
        control={control}
        name="description"
        rules={{ required: 'Description is required' }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              errors.description && styles.inputError,
            ]}
            placeholder="Enter event description"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={3}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.description && (
        <Text style={styles.error}>{errors.description.message}</Text>
      )}

      {/* Event Date */}
      <Text style={styles.label}>Event Date</Text>
      <TouchableOpacity
        style={styles.dateButton}
        onPress={() => setShowDatePicker(true)}
      >
        <Text style={styles.dateText}>{eventDate.toDateString()}</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <DateTimePicker
          value={eventDate}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) setEventDate(selectedDate);
          }}
        />
      )}

      {/* Event Time */}
      <Text style={styles.label}>Event Time</Text>
      <TouchableOpacity
        style={styles.dateButton}
        onPress={() => setShowTimePicker(true)}
      >
        <Text style={styles.dateText}>{eventTime}</Text>
      </TouchableOpacity>
      {showTimePicker && (
        <DateTimePicker
          value={eventDate}
          mode="time"
          is24Hour={true}
          display="default"
          onChange={(event, selectedDate) => {
            setShowTimePicker(false);
            if (selectedDate) {
              const h = String(selectedDate.getHours()).padStart(2, '0');
              const m = String(selectedDate.getMinutes()).padStart(2, '0');
              setEventTime(`${h}:${m}`);
            }
          }}
        />
      )}

      {/* Location */}
      <Text style={styles.label}>Location</Text>
      <Controller
        control={control}
        name="location"
        rules={{ required: 'Location is required' }}
        render={({ field: { onChange, value } }) => (
          <View style={styles.chipsContainer}>
            {LOCATION_OPTIONS.map((loc) => (
              <TouchableOpacity
                key={loc}
                style={[
                  styles.chip,
                  value === loc && styles.chipSelected,
                ]}
                onPress={() => onChange(loc)}
              >
                <Text
                  style={[
                    styles.chipText,
                    value === loc && styles.chipTextSelected,
                  ]}
                >
                  {loc === 'Other' ? 'Other…' : loc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      />
      {errors.location && (
        <Text style={styles.error}>{errors.location.message}</Text>
      )}

      {/* Custom Location (if Other) */}
      <Controller
        control={control}
        name="custom_location"
        render={({ field: { onChange, onBlur, value }, formState }) => {
          const locationValue = formState?.defaultValues?.location; // solo para evitar warning

          return (
            <>
              {/** mostrémoslo si en el state actual se eligió Other */}
            </>
          );
        }}
      />

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleSubmit(onSubmit)}
        >
          <Text style={styles.buttonText}>Create Event</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  label: {
    fontWeight: '600',
    marginBottom: 6,
    color: '#E5E7EB',
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: '#020617',
    color: '#E5E7EB',
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: '#F87171',
  },
  error: {
    color: '#F87171',
    marginBottom: 10,
    fontSize: 13,
  },
  dateButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#1E293B',
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  dateText: {
    color: '#E5E7EB',
    fontSize: 14,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#020617',
  },
  chipSelected: {
    borderColor: '#6366F1',
    backgroundColor: '#111827',
  },
  chipText: {
    color: '#E5E7EB',
    fontSize: 12,
  },
  chipTextSelected: {
    color: '#C7D2FE',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 10,
  },
  cancelButton: {
    backgroundColor: '#475569',
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
  },
  createButton: {
    backgroundColor: '#6366F1',
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
  },
  buttonText: {
    color: '#F9FAFB',
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default EventForm;
