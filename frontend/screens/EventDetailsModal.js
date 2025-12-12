// screens/EventDetailsModal.js
import React, { useState, useEffect, useRef, useContext, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  TextInput,
  ScrollView,
  Image,
  Platform,
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { format } from 'date-fns';

import EditEventModal from './EditEventModal';
import { AuthContext } from '../AuthContext';

import api, {
  deleteEventById,
  addParticipantsByEmail,
  getParticipants,
  removeParticipantByEmail,
  uploadEventImage,
  getEventMedia,
  uploadEventFile,
  deleteEventImage,
  deleteEventFile,
} from '../services/api';

import {
  deleteEventLocal,
  addParticipantLocal,
  getParticipantsLocal,
  removeParticipantLocal,
  addImageLocal,
  getImagesLocal,
  deleteImageLocal,
  addFileLocal,
  getFilesLocal,
  deleteFileLocal,
} from '../database/db';

const ADMIN_EMAILS = ['info@softwareclub.com'];
const ADMIN_ROLES = ['SOFTWARE_CLUB', 'EB_MEMBER'];

const API_BASE_URL = api?.defaults?.baseURL || ''; // e.g. http://x.x.x.x:5000/api
const FILE_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, ''); // e.g. http://x.x.x.x:5000

const Tabs = {
  OVERVIEW: 'OVERVIEW',
  MEDIA: 'MEDIA',
  ATTENDEES: 'ATTENDEES',
};

const Chip = ({ icon, label, variant = 'default' }) => (
  <View style={[styles.chip, variant === 'primary' && styles.chipPrimary]}>
    {!!icon && <AntDesign name={icon} size={13} color="#E9E9FF" style={{ marginRight: 6 }} />}
    <Text style={[styles.chipText, variant === 'primary' && styles.chipTextPrimary]}>
      {label}
    </Text>
  </View>
);

const Section = ({ title, right, children }) => (
  <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {right ? <View>{right}</View> : null}
    </View>
    <View style={styles.sectionBody}>{children}</View>
  </View>
);

const Divider = () => <View style={styles.divider} />;

const EventDetailsModal = ({ visible, onClose, event, onUpdate, userId, navigation }) => {
  const { user, isBackendActive } = useContext(AuthContext);

  // Hooks (always same order)
  const [activeTab, setActiveTab] = useState(Tabs.OVERVIEW);
  const [editModalVisible, setEditModalVisible] = useState(false);

  const [participants, setParticipants] = useState([]);
  const [email, setEmail] = useState('');

  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);

  const [isAttending, setIsAttending] = useState(false);

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaLibraryPermission] = MediaLibrary.usePermissions();
  const cameraRef = useRef(null);

  const hasEvent = !!event;

  // Permissions
  const isEventOwner = hasEvent && userId === event?.user?._id;
  const currentEmail = (user?.email || '').toLowerCase().trim();
  const isAdminEmail = ADMIN_EMAILS.includes(currentEmail);
  const isAdminRole = ADMIN_ROLES.includes(user?.role);

  const canManageEvent = isEventOwner || isAdminEmail || isAdminRole;
  const canSeeAttendees = canManageEvent;

  const handleRestrictedAction = (actionName) => {
    if (!canManageEvent) {
      Alert.alert('Permission Denied', `Only admins can ${actionName}.`);
      return false;
    }
    return true;
  };

  // Date/Time/Location formatting
  const { formattedDate, formattedTime, locationLabel } = useMemo(() => {
    if (!hasEvent) {
      return { formattedDate: 'N/A', formattedTime: '', locationLabel: 'TBA' };
    }

    const iso = event.event_date || event.start_date || null;
    const time = event.event_time || '';
    const loc =
      event.location === 'Other'
        ? event.custom_location || 'Other'
        : event.location || 'TBA';

    let dateStr = 'N/A';
    try {
      if (iso) dateStr = format(new Date(iso), 'MMM dd, yyyy');
    } catch (e) {
      console.log('Date format error:', e.message);
    }

    return { formattedDate: dateStr, formattedTime: time, locationLabel: loc };
  }, [hasEvent, event]);

  const ownerName = useMemo(() => {
    if (!hasEvent) return 'Unknown';
    return event?.user?.name || event?.user_name || 'Software Club';
  }, [hasEvent, event]);

  // ======================
  // Data fetchers
  // ======================
  const fetchParticipants = async () => {
    if (!hasEvent || !event?._id) return;

    try {
      if (isBackendActive) {
        const { participants: backendParticipants } = await getParticipants(event._id);
        setParticipants(backendParticipants || []);
      } else {
        const localParticipants = await getParticipantsLocal(event._id);
        setParticipants(localParticipants || []);
      }
    } catch (err) {
      console.log('fetchParticipants error:', err);
      setParticipants([]);
    }
  };

  const fetchMedia = async () => {
    if (!hasEvent || !event?._id) return;

    try {
      if (isBackendActive) {
        const media = await getEventMedia(event._id);
        const formattedImages = (media.images || []).map((img) => ({
          uri: img,
          backendId: img,
        }));
        setImages(formattedImages);
        setFiles(media.files || []);
      } else {
        const localImages = await getImagesLocal(event._id);
        const localFiles = await getFilesLocal(event._id);
        setImages(localImages || []);
        setFiles(localFiles || []);
      }
    } catch (err) {
      console.log('fetchMedia error:', err);
      setImages([]);
      setFiles([]);
    }
  };

  const syncIsAttending = () => {
    const me = (user?.email || '').toLowerCase().trim();
    if (!me) return setIsAttending(false);

    const normalized = (participants || []).map((p) =>
      typeof p === 'string' ? p.toLowerCase().trim() : (p?.email || '').toLowerCase().trim()
    );

    setIsAttending(normalized.includes(me));
  };

  useEffect(() => {
    if (visible && hasEvent && event?._id) {
      fetchParticipants();
      fetchMedia();
      setActiveTab(Tabs.OVERVIEW);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, hasEvent, event?._id, isBackendActive]);

  useEffect(() => {
    syncIsAttending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participants, user?.email]);

  // ======================
  // Actions
  // ======================
  const handleAttend = async () => {
    if (!hasEvent || !event?._id) return;

    const myEmail = user?.email?.trim();
    if (!myEmail) return Alert.alert('Error', 'Missing user email');

    if (isAttending) {
      Alert.alert('Already attending', 'You are already marked as attending ✅');
      return;
    }

    try {
      if (isBackendActive) {
        await addParticipantsByEmail(event._id, [myEmail]);
      }
      // Always save local too
      await addParticipantLocal(event._id, myEmail);

      await fetchParticipants();
      Alert.alert('Done', 'You are marked as attending ✅');
    } catch (e) {
      console.log('Attend error:', e);
      Alert.alert('Error', 'Could not mark attendance.');
    }
  };

  const handleAddParticipant = async () => {
    if (!handleRestrictedAction('add participants') || !hasEvent) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return Alert.alert('Error', 'Email is required');

    try {
      if (isBackendActive) {
        await addParticipantsByEmail(event._id, [trimmedEmail]);
      }
      await addParticipantLocal(event._id, trimmedEmail);

      setEmail('');
      await fetchParticipants();
      Alert.alert('Success', `${trimmedEmail} added.`);
    } catch (e) {
      console.log('Add participant error:', e);
      Alert.alert('Error', 'Could not add participant.');
    }
  };

  const handleRemoveParticipant = async (participantEmail) => {
    if (!handleRestrictedAction('remove participants') || !hasEvent) return;

    Alert.alert('Remove attendee', `Remove ${participantEmail}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            if (isBackendActive) {
              await removeParticipantByEmail(event._id, participantEmail);
            }
            await removeParticipantLocal(event._id, participantEmail);
            await fetchParticipants();
          } catch (e) {
            console.log('Remove participant error:', e);
            Alert.alert('Error', 'Could not remove attendee.');
          }
        },
      },
    ]);
  };

  const handleDeleteEvent = async () => {
    if (!handleRestrictedAction('delete this event') || !hasEvent) return;

    Alert.alert('Delete Event', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (event._id) {
              if (isBackendActive) await deleteEventById(event._id);
              await deleteEventLocal(event._id);
            }
            await onUpdate?.();
            onClose?.();
          } catch (e) {
            console.log('Delete event error:', e);
            Alert.alert('Error', 'Could not delete event.');
          }
        },
      },
    ]);
  };

  const openGallery = async () => {
    if (!handleRestrictedAction('upload images') || !hasEvent) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const imageUri = result.assets[0].uri;

        if (isBackendActive) {
          const uploaded = await uploadEventImage(event._id, imageUri);
          const backendImages = uploaded.images || [];
          const lastUri = backendImages[backendImages.length - 1];
          await addImageLocal(event._id, lastUri, lastUri);
        } else {
          await addImageLocal(event._id, imageUri, imageUri);
        }

        await fetchMedia();
        Alert.alert('Success', 'Image uploaded.');
      }
    } catch (e) {
      console.log('openGallery error:', e);
      Alert.alert('Error', 'Could not upload image.');
    }
  };

  const openCamera = async () => {
    if (!handleRestrictedAction('upload images') || !hasEvent) return;

    if (!cameraPermission?.granted || !mediaLibraryPermission?.granted) {
      Alert.alert(
        'Permissions Required',
        'Camera and Media Library permissions are required.',
        [
          { text: 'Grant Camera', onPress: () => requestCameraPermission() },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets?.length > 0) {
        // optional: save to gallery
        await MediaLibrary.createAssetAsync(result.assets[0].uri);
        Alert.alert('Saved', 'Image saved to gallery.');
      }
    } catch (e) {
      console.log('openCamera error:', e);
    }
  };

  const handleDeleteImage = async (imageUri, backendId) => {
    if (!handleRestrictedAction('delete images') || !hasEvent) return;

    Alert.alert('Delete image', 'Remove this image?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (isBackendActive) {
              let relativePath = imageUri;
              if (FILE_BASE_URL && imageUri.startsWith(FILE_BASE_URL)) {
                relativePath = imageUri.replace(FILE_BASE_URL, '');
              }
              await deleteEventImage(event._id, relativePath);
            }

            await deleteImageLocal(event._id, backendId);
            setImages((prev) => prev.filter((img) => img.backendId !== backendId));
          } catch (e) {
            console.log('delete image error:', e);
            Alert.alert('Error', 'Could not delete image.');
          }
        },
      },
    ]);
  };

  const uploadFile = async () => {
    if (!handleRestrictedAction('upload files') || !hasEvent) return;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (result.type === 'success' || result.assets) {
        const fileUri = result.uri || result.assets[0]?.uri;
        const fileName = result.name || result.assets[0]?.name;
        const fileType = result.mimeType || result.assets[0]?.mimeType;

        if (isBackendActive) {
          const uploaded = await uploadEventFile(
            event._id,
            fileUri,
            fileType || 'application/octet-stream'
          );
          setFiles(uploaded.files || []);
        } else {
          await addFileLocal(event._id, fileUri);
          const localFiles = await getFilesLocal(event._id);
          setFiles(localFiles || []);
        }

        Alert.alert('Uploaded', fileName || 'File uploaded');
      }
    } catch (e) {
      console.log('uploadFile error:', e);
      Alert.alert('Error', 'Could not upload file.');
    }
  };

  const handleDeleteFile = async (filePath) => {
    if (!handleRestrictedAction('delete files') || !hasEvent) return;

    Alert.alert('Delete file', 'Remove this file?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (isBackendActive) {
              let relativePath = filePath;
              if (FILE_BASE_URL && filePath.startsWith(FILE_BASE_URL)) {
                relativePath = filePath.replace(FILE_BASE_URL, '');
              }
              const updated = await deleteEventFile(event._id, relativePath);
              setFiles(updated.files || []);
            } else {
              await deleteFileLocal(event._id, filePath);
              const localFiles = await getFilesLocal(event._id);
              setFiles(localFiles || []);
            }
          } catch (e) {
            console.log('deleteFile error:', e);
            Alert.alert('Error', 'Could not delete file.');
          }
        },
      },
    ]);
  };

  const downloadAndShareFile = async (urlOrPath) => {
    try {
      const fileName = (urlOrPath || '').split('/').pop() || `file-${Date.now()}`;
      const completeUrl =
        urlOrPath.startsWith('http') || !FILE_BASE_URL ? urlOrPath : `${FILE_BASE_URL}${urlOrPath}`;

      const localUri = `${FileSystem.documentDirectory}${fileName}`;
      const { uri } = await FileSystem.downloadAsync(completeUrl, localUri);

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) return Alert.alert('Error', 'Sharing not available on this device.');

      await Sharing.shareAsync(uri);
    } catch (e) {
      console.log('download/share error:', e);
      Alert.alert('Error', 'Could not download/share the file.');
    }
  };

  const handleSave = async () => {
    try {
      await onUpdate?.();
      setEditModalVisible(false);
      setTimeout(() => onClose?.(), 200);
    } catch (e) {
      console.log('handleSave error:', e);
    }
  };

  // ======================
  // Render guards
  // ======================
  if (!visible) return null;

  const attendeeCount = participants?.length || 0;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Event Details</Text>
              <Text style={styles.modalSubtitle}>
                {formattedDate}
                {formattedTime ? ` · ${formattedTime}` : ''}
                {locationLabel ? ` · ${locationLabel}` : ''}
              </Text>
            </View>

            <Pressable onPress={onClose} style={styles.iconBtn}>
              <AntDesign name="close" size={20} color="#EDEBFF" />
            </Pressable>
          </View>

          <Divider />

          {!hasEvent ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No event selected</Text>
              <Text style={styles.emptyText}>Open an event card to see details here.</Text>
            </View>
          ) : (
            <>
              {/* Quick chips */}
              <View style={styles.chipRow}>
                <Chip icon="user" label={ownerName} />
                <Chip icon="team" label={`${attendeeCount} attending`} />
                {canManageEvent ? (
                  <Chip icon="Safety" label="Admin view" variant="primary" />
                ) : (
                  <Chip icon="staro" label={isAttending ? 'Attending' : 'Guest'} />
                )}
              </View>

              {/* Tabs */}
              <View style={styles.tabs}>
                <Pressable
                  onPress={() => setActiveTab(Tabs.OVERVIEW)}
                  style={[styles.tab, activeTab === Tabs.OVERVIEW && styles.tabActive]}
                >
                  <Text style={[styles.tabText, activeTab === Tabs.OVERVIEW && styles.tabTextActive]}>
                    Overview
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab(Tabs.MEDIA)}
                  style={[styles.tab, activeTab === Tabs.MEDIA && styles.tabActive]}
                >
                  <Text style={[styles.tabText, activeTab === Tabs.MEDIA && styles.tabTextActive]}>
                    Media
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab(Tabs.ATTENDEES)}
                  style={[styles.tab, activeTab === Tabs.ATTENDEES && styles.tabActive]}
                >
                  <Text style={[styles.tabText, activeTab === Tabs.ATTENDEES && styles.tabTextActive]}>
                    Attendees
                  </Text>
                </Pressable>
              </View>

              {/* Content */}
              <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 120 }}>
                {/* OVERVIEW TAB */}
                {activeTab === Tabs.OVERVIEW && (
                  <>
                    <Section title="Title">
                      <Text style={styles.valueText}>{event.title || 'Untitled'}</Text>
                    </Section>

                    <Section title="Description">
                      <Text style={styles.valueText}>
                        {event.description?.trim() ? event.description : 'No description provided.'}
                      </Text>
                    </Section>

                    <Section
                      title="Event info"
                      right={
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <View style={styles.pill}>
                            <AntDesign name="calendar" size={14} color="#C9C8FF" />
                            <Text style={styles.pillText}>{formattedDate}</Text>
                          </View>
                          {formattedTime ? (
                            <View style={styles.pill}>
                              <AntDesign name="clockcircleo" size={14} color="#C9C8FF" />
                              <Text style={styles.pillText}>{formattedTime}</Text>
                            </View>
                          ) : null}
                        </View>
                      }
                    >
                      <View style={styles.kvRow}>
                        <Text style={styles.kvKey}>Location</Text>
                        <Text style={styles.kvValue}>{locationLabel}</Text>
                      </View>

                      <View style={styles.kvRow}>
                        <Text style={styles.kvKey}>Owner</Text>
                        <Text style={styles.kvValue}>{ownerName}</Text>
                      </View>
                    </Section>

                    {canManageEvent && (
                      <Section title="Admin actions">
                        <View style={styles.adminActionsRow}>
                          <Pressable
                            style={[styles.smallBtn, styles.smallBtnPrimary]}
                            onPress={() => setEditModalVisible(true)}
                          >
                            <AntDesign name="edit" size={16} color="#FFFFFF" />
                            <Text style={styles.smallBtnText}>Edit</Text>
                          </Pressable>

                          <Pressable style={[styles.smallBtn, styles.smallBtnDanger]} onPress={handleDeleteEvent}>
                            <AntDesign name="delete" size={16} color="#FFFFFF" />
                            <Text style={styles.smallBtnText}>Delete</Text>
                          </Pressable>
                        </View>
                      </Section>
                    )}
                  </>
                )}

                {/* MEDIA TAB */}
                {activeTab === Tabs.MEDIA && (
                  <>
                    <Section
                      title="Photos"
                      right={
                        canManageEvent ? (
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Pressable style={styles.inlineBtn} onPress={openCamera}>
                              <AntDesign name="camerao" size={16} color="#EDEBFF" />
                              <Text style={styles.inlineBtnText}>Camera</Text>
                            </Pressable>
                            <Pressable style={styles.inlineBtn} onPress={openGallery}>
                              <AntDesign name="picture" size={16} color="#EDEBFF" />
                              <Text style={styles.inlineBtnText}>Upload</Text>
                            </Pressable>
                          </View>
                        ) : null
                      }
                    >
                      {images?.length ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          {images.map((img, idx) => (
                            <View key={`${img.uri}-${idx}`} style={styles.photoCard}>
                              <Image source={{ uri: img.uri }} style={styles.photo} />
                              {canManageEvent && (
                                <Pressable
                                  style={styles.photoDelete}
                                  onPress={() => handleDeleteImage(img.uri, img.backendId)}
                                >
                                  <AntDesign name="delete" size={14} color="#fff" />
                                </Pressable>
                              )}
                            </View>
                          ))}
                        </ScrollView>
                      ) : (
                        <Text style={styles.mutedText}>No photos yet.</Text>
                      )}
                    </Section>

                    <Section
                      title="Files"
                      right={
                        canManageEvent ? (
                          <Pressable style={styles.inlineBtn} onPress={uploadFile}>
                            <AntDesign name="cloudupload" size={16} color="#EDEBFF" />
                            <Text style={styles.inlineBtnText}>Upload</Text>
                          </Pressable>
                        ) : null
                      }
                    >
                      {files?.length ? (
                        <View style={{ gap: 10 }}>
                          {files.map((f, idx) => {
                            const name = (f || '').split('/').pop() || `File ${idx + 1}`;
                            return (
                              <View key={`${f}-${idx}`} style={styles.fileRow}>
                                <Pressable style={{ flex: 1 }} onPress={() => downloadAndShareFile(f)}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={styles.fileIcon}>
                                      <AntDesign name="filetext1" size={16} color="#EDEBFF" />
                                    </View>
                                    <View style={{ marginLeft: 10, flex: 1 }}>
                                      <Text style={styles.fileName} numberOfLines={1}>
                                        {name}
                                      </Text>
                                      <Text style={styles.fileHint}>Tap to download/share</Text>
                                    </View>
                                  </View>
                                </Pressable>

                                {canManageEvent && (
                                  <Pressable onPress={() => handleDeleteFile(f)} style={styles.fileDeleteBtn}>
                                    <AntDesign name="delete" size={16} color="#FFB4B4" />
                                  </Pressable>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      ) : (
                        <Text style={styles.mutedText}>No files yet.</Text>
                      )}
                    </Section>
                  </>
                )}

                {/* ATTENDEES TAB */}
                {activeTab === Tabs.ATTENDEES && (
                  <>
                    <Section
                      title="Your status"
                      right={
                        <View style={[styles.statusBadge, isAttending ? styles.statusOn : styles.statusOff]}>
                          <Text style={styles.statusText}>{isAttending ? 'Attending ✅' : 'Not attending'}</Text>
                        </View>
                      }
                    >
                      <Text style={styles.valueText}>
                        {isAttending
                          ? "You're on the attendee list."
                          : "Tap 'Attend' below to register your attendance."}
                      </Text>
                    </Section>

                    <Section
                      title="Attendees"
                      right={<Text style={styles.counterText}>{attendeeCount}</Text>}
                    >
                      {!canSeeAttendees ? (
                        <Text style={styles.mutedText}>
                          Attendee list is visible to admins only.
                        </Text>
                      ) : attendeeCount ? (
                        <View style={{ gap: 8 }}>
                          {(participants || []).map((p, idx) => {
                            const pEmail = typeof p === 'string' ? p : p?.email;
                            const pName = typeof p === 'string' ? p : p?.name || p?.email || 'User';

                            return (
                              <View key={`${pEmail || idx}-${idx}`} style={styles.attendeeRow}>
                                <View style={styles.avatar}>
                                  <Text style={styles.avatarText}>
                                    {(pName || 'U').slice(0, 1).toUpperCase()}
                                  </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.attendeeName} numberOfLines={1}>
                                    {pName}
                                  </Text>
                                  <Text style={styles.attendeeEmail} numberOfLines={1}>
                                    {pEmail || ''}
                                  </Text>
                                </View>

                                {canManageEvent && pEmail ? (
                                  <Pressable onPress={() => handleRemoveParticipant(pEmail)} style={styles.kebabBtn}>
                                    <AntDesign name="delete" size={16} color="#FFB4B4" />
                                  </Pressable>
                                ) : null}
                              </View>
                            );
                          })}
                        </View>
                      ) : (
                        <Text style={styles.mutedText}>No attendees yet.</Text>
                      )}
                    </Section>

                    {canManageEvent && (
                      <Section title="Add attendee">
                        <View style={styles.addRow}>
                          <View style={styles.inputWrap}>
                            <AntDesign name="mail" size={16} color="#B9B8FF" />
                            <TextInput
                              style={styles.input}
                              placeholder="Enter email"
                              placeholderTextColor="#8D8CCF"
                              value={email}
                              onChangeText={setEmail}
                              autoCapitalize="none"
                            />
                          </View>

                          <Pressable style={styles.addBtn} onPress={handleAddParticipant}>
                            <Text style={styles.addBtnText}>Add</Text>
                          </Pressable>
                        </View>
                      </Section>
                    )}
                  </>
                )}
              </ScrollView>

              {/* Bottom Bar (new design) */}
              <View style={styles.bottomBar}>
                <Pressable
                  onPress={handleAttend}
                  disabled={isAttending}
                  style={[
                    styles.primaryBtn,
                    isAttending && { opacity: 0.55 },
                  ]}
                >
                  <AntDesign name="checkcircleo" size={18} color="#0B0B10" />
                  <Text style={styles.primaryBtnText}>
                    {isAttending ? 'Attending' : 'Attend'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (!isBackendActive) {
                      Alert.alert('Offline', 'Chat requires backend connection.');
                      return;
                    }
                    onClose?.();
                    navigation?.navigate('Chat', { eventId: event._id, eventTitle: event.title });
                  }}
                  style={[styles.secondaryBtn, !isBackendActive && { opacity: 0.55 }]}
                >
                  <AntDesign name="message1" size={18} color="#EDEBFF" />
                  <Text style={styles.secondaryBtnText}>Chat</Text>
                </Pressable>
              </View>

              {/* Edit Modal */}
              <EditEventModal
                visible={editModalVisible}
                onClose={() => setEditModalVisible(false)}
                eventId={event._id || event.id}
                userId={userId}
                title={event.title}
                description={event.description}
                startDate={event.start_date || event.event_date}
                endDate={event.end_date || event.event_date}
                onSave={handleSave}
              />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default EventDetailsModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,10,14,0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  sheet: {
    width: '100%',
    maxWidth: 560,
    height: '92%',
    backgroundColor: '#12121A',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(140,145,250,0.28)',
    overflow: 'hidden',
  },

  topBar: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    color: '#F3F2FF',
    fontSize: 18,
    fontFamily: 'SpaceMono-Bold',
    letterSpacing: 0.3,
  },
  modalSubtitle: {
    color: '#AEB0D9',
    marginTop: 4,
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(137,145,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  chipRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(137,145,250,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipPrimary: {
    backgroundColor: 'rgba(60,73,246,0.22)',
    borderColor: 'rgba(60,73,246,0.35)',
  },
  chipText: {
    color: '#D7D7FF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },
  chipTextPrimary: {
    color: '#EDEBFF',
  },

  tabs: {
    marginTop: 12,
    marginHorizontal: 16,
    padding: 4,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: 'rgba(137,145,250,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.22)',
  },
  tabText: {
    color: '#AEB0D9',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },
  tabTextActive: {
    color: '#F3F2FF',
  },

  content: {
    marginTop: 12,
    paddingHorizontal: 16,
  },

  section: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#D7D7FF',
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
  },
  sectionBody: {},

  valueText: {
    color: '#F3F2FF',
    fontSize: 13,
    fontFamily: 'Helvetica',
    lineHeight: 18,
  },
  mutedText: {
    color: '#A0A3C7',
    fontSize: 13,
    fontFamily: 'Helvetica',
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(137,145,250,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: {
    color: '#EDEBFF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },

  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  kvKey: {
    color: '#AEB0D9',
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
  },
  kvValue: {
    color: '#F3F2FF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
    maxWidth: '70%',
    textAlign: 'right',
  },

  adminActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  smallBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  smallBtnPrimary: {
    backgroundColor: '#3C49F6',
  },
  smallBtnDanger: {
    backgroundColor: '#E74C3C',
  },
  smallBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },

  inlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(137,145,250,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
  },
  inlineBtnText: {
    color: '#EDEBFF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },

  photoCard: {
    width: 156,
    height: 156,
    borderRadius: 16,
    overflow: 'hidden',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoDelete: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: 'rgba(231,76,60,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  fileIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(137,145,250,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileName: {
    color: '#F3F2FF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },
  fileHint: {
    color: '#A0A3C7',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'Roboto-Regular',
  },
  fileDeleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(231,76,60,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(231,76,60,0.20)',
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusOn: {
    backgroundColor: 'rgba(46,204,113,0.16)',
    borderColor: 'rgba(46,204,113,0.28)',
  },
  statusOff: {
    backgroundColor: 'rgba(231,76,60,0.12)',
    borderColor: 'rgba(231,76,60,0.22)',
  },
  statusText: {
    color: '#F3F2FF',
    fontSize: 11,
    fontFamily: 'Roboto-Medium',
  },
  counterText: {
    color: '#F3F2FF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
    backgroundColor: 'rgba(137,145,250,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.20)',
  },

  attendeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: 'rgba(137,145,250,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#F3F2FF',
    fontSize: 14,
    fontFamily: 'Roboto-Medium',
  },
  attendeeName: {
    color: '#F3F2FF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },
  attendeeEmail: {
    color: '#A0A3C7',
    fontSize: 11,
    marginTop: 2,
    fontFamily: 'Roboto-Regular',
  },
  kebabBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(231,76,60,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(231,76,60,0.18)',
  },

  addRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.18)',
  },
  input: {
    flex: 1,
    color: '#F3F2FF',
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
  },
  addBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#3C49F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
  },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(18,18,26,0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#EDEBFF',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtnText: {
    color: '#0B0B10',
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
  },
  secondaryBtn: {
    width: 120,
    backgroundColor: 'rgba(137,145,250,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(137,145,250,0.22)',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtnText: {
    color: '#EDEBFF',
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
  },

  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  emptyTitle: {
    color: '#F3F2FF',
    fontSize: 16,
    fontFamily: 'Roboto-Medium',
  },
  emptyText: {
    color: '#A0A3C7',
    fontSize: 12,
    fontFamily: 'Roboto-Regular',
    marginTop: 8,
    textAlign: 'center',
  },
});
