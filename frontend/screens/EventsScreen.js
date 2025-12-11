import React, { useEffect, useState, useCallback, useContext } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Image,
} from 'react-native';
import { format } from 'date-fns';
import { AuthContext } from '../AuthContext';
import api from '../services/api';
import CreateEventModal from './CreateEventModal';
import EventDetailsModal from './EventDetailsModal';
import { getAllEvents } from '../database/db';

const EventsScreen = () => {
  const { user, isBackendActive } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const canCreateEvents =
    user && (user.role === 'SOFTWARE_CLUB' || user.role === 'EB_MEMBER');

  const fetchEvents = useCallback(async () => {
    if (!user) return;

    try {
      if (isBackendActive) {
        console.log('Fetching events from backend...');
        const response = await api.get('/events');
        setEvents(response.data || []);
      } else {
        console.log('Fetching events from local database...');
        const localEvents = await getAllEvents();
        setEvents(localEvents || []);
      }
    } catch (error) {
      console.log('Error fetching events:', error);
      Alert.alert('Error', 'Could not fetch events.');
    }
  }, [user, isBackendActive]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleEventPress = (event) => {
    console.log('Selected Event:', event);
    setSelectedEvent(event);
    setDetailsModalVisible(true);
  };

  const renderEventCard = ({ item }) => {
    // Soportar modelo nuevo y viejo
    const isoDate = item.event_date || item.start_date || null;
    let formattedDate = 'No date';

    try {
      if (isoDate) {
        formattedDate = format(new Date(isoDate), 'MM-dd-yyyy');
      }
    } catch (e) {
      console.log(
        'Error formatting date for event',
        item._id || item.id,
        e.message
      );
    }

    const time = item.event_time || '';
    const locationLabel =
      item.location === 'Other'
        ? item.custom_location || 'Other'
        : item.location || 'TBA';

    const ownerName =
      item?.user?.name ||
      item?.user_name || // por si en local lo mapearas distinto
      'Software Club';

    return (
      <TouchableOpacity
        style={styles.eventCard}
        onPress={() => handleEventPress(item)}
      >
        <Text style={styles.eventTitle}>{item.title}</Text>

        {!!item.description && (
          <Text style={styles.eventDescription}>{item.description}</Text>
        )}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Date: </Text>
          <Text style={styles.infoValue}>{formattedDate}</Text>
          {time ? <Text style={styles.infoValue}>{`  ·  ${time}`}</Text> : null}
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Location: </Text>
          <Text style={styles.infoValue}>{locationLabel}</Text>
        </View>

        <View style={styles.ownerContainer}>
          <Text style={styles.ownerText}>
            Event Owner:{' '}
            <Text style={styles.ownerName}>{ownerName}</Text>
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.titleContainer}>
          <View style={styles.leftHeader}>
            <Image
              source={require('../assets/bluesc.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.appName}>SC Hub</Text>
              <Text style={styles.title}>Events</Text>
            </View>
          </View>
        </View>

        {/* Events List */}
        <FlatList
          data={events}
          keyExtractor={(item) =>
            item._id?.toString() ||
            item.id?.toString() ||
            `${item.title}-${Math.random()}`
          }
          contentContainerStyle={styles.listContent}
          renderItem={renderEventCard}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                No events yet. Stay tuned! 🎉
              </Text>
            </View>
          }
        />

        {/* FAB para crear evento (solo roles permitidos) */}
        {canCreateEvents && (
          <TouchableOpacity
            style={styles.addEventButton}
            onPress={() => setModalVisible(true)}
          >
            <View style={styles.fab}>
              <Image
                source={require('../assets/gariok.png')}
                style={styles.fabImage}
                resizeMode="contain"
              />
            </View>
          </TouchableOpacity>
        )}

        {/* Create Event Modal */}
        <CreateEventModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          onEventCreated={() => {
            fetchEvents();
            setModalVisible(false);
          }}
        />

        {/* Event Details Modal */}
        <EventDetailsModal
          visible={detailsModalVisible}
          event={selectedEvent}
          userId={user?.user_id}
          onClose={() => setDetailsModalVisible(false)}
          onUpdate={fetchEvents}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 44,
    height: 44,
    marginRight: 10,
  },
  appName: {
    fontSize: 14,
    color: '#8991fa',
    fontFamily: 'Roboto-Regular',
  },
  title: {
    fontSize: 28,
    color: '#e5e5e5',
    fontFamily: 'SpaceMono-Bold',
    letterSpacing: 0.5,
  },
  listContent: {
    paddingBottom: 100,
  },
  eventCard: {
    backgroundColor: '#e5e5e5',
    padding: 16,
    marginVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#8991fa',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  eventTitle: {
    fontSize: 18,
    marginBottom: 6,
    color: '#1a1a1a',
    fontFamily: 'Roboto-Medium',
  },
  eventDescription: {
    fontStyle: 'italic',
    textAlign: 'justify',
    color: '#1a1a1a',
    fontFamily: 'Helvetica',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    marginTop: 4,
    flexWrap: 'wrap',
  },
  infoLabel: {
    fontFamily: 'Roboto-Medium',
    color: '#3c49f6',
  },
  infoValue: {
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  ownerContainer: {
    marginTop: 10,
  },
  ownerText: {
    fontSize: 13,
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  ownerName: {
    fontFamily: 'Roboto-Medium',
    color: '#5c67f8',
  },
  addEventButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
  },
  fab: {
    backgroundColor: '#3c49f6',
    borderRadius: 28,
    padding: 10,
    shadowColor: '#3c49f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  fabImage: {
    width: 28,
    height: 28,
  },
  emptyState: {
    marginTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#e5e5e5',
    fontFamily: 'Roboto-Regular',
    fontSize: 14,
  },
});

export default EventsScreen;
