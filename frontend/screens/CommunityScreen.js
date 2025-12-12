// screens/CommunityScreen.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Linking,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AntDesign } from '@expo/vector-icons';

// DATA MOCK – luego lo puedes pasar a venir del backend / JSON
const socialLinks = [
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@softwareclub.ku',
    url: 'https://www.instagram.com/softwareclub.ku/',
    icon: 'logo-instagram',
  },
  // Aquí luego puedes agregar TikTok, LinkedIn, etc.
];

const pastMeetups = [
  {
    id: 'm1',
    title: 'React Native Kickoff Lab',
    date: 'Nov 22, 2025',
    tag: 'Mobile & Expo',
    highlight: 'Hands-on setup + first screens',
  },
  {
    id: 'm2',
    title: 'Git & GitHub Flow Session',
    date: 'Oct 15, 2025',
    tag: 'Version Control',
    highlight: 'Branching, PRs & team workflows',
  },
  {
    id: 'm3',
    title: 'Cloud & AWS Evening',
    date: 'Sep 30, 2025',
    tag: 'Cloud Computing',
    highlight: 'Intro to EC2, S3 & architecture',
  },
];

const teamMembers = [
  {
    id: 't1',
    name: 'Software Club Board',
    role: 'Leaders & Coordinators',
    initials: 'SC',
    focus: 'Organizing events, labs & collabs.',
  },
  {
    id: 't2',
    name: 'Community Mentors',
    role: 'Technical Support',
    initials: 'CM',
    focus: 'Helping with code, projects & reviews.',
  },
  {
    id: 't3',
    name: 'Core Members',
    role: 'Active Participants',
    initials: '✦',
    focus: 'Attending sessions, proposing ideas & building projects.',
  },
  // luego puedes cambiar esto por nombres reales + fotos
];

const CommunityScreen = () => {
  const openLink = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (err) {
      console.log('Error opening URL:', err);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.screenTitle}>Community Hub</Text>
            <Text style={styles.screenSubtitle}>
              Get to know the Software Club, past events & where to find us.
            </Text>
          </View>
          <Ionicons name="people-circle" size={32} color="#f28500" />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* SOCIAL CARD */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons name="share-social" size={18} color="#f28500" />
                <Text style={styles.cardTitle}>Stay Connected</Text>
              </View>
              <Text style={styles.pill}>Social</Text>
            </View>
            <Text style={styles.cardDescription}>
              Follow us on our socials for event announcements, behind-the-scenes,
              and recaps of what the community is building.
            </Text>

            {socialLinks.map((item) => (
              <View key={item.id} style={styles.socialRow}>
                <View style={styles.socialLeft}>
                  <Ionicons name={item.icon} size={22} color="#8991fa" />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.socialLabel}>{item.label}</Text>
                    <Text style={styles.socialHandle}>{item.handle}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => openLink(item.url)}
                >
                  <Text style={styles.socialButtonText}>Open</Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* TODO: Cuando tengas assets, puedes agregar un banner aquí
              <Image
                source={require('../assets/clubresources/your-banner.png')}
                style={styles.socialImage}
              />
            */}
          </View>

          {/* PAST MEETINGS CARD */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons name="calendar-outline" size={18} color="#f28500" />
                <Text style={styles.cardTitle}>Past Meetups</Text>
              </View>
              <Text style={styles.pill}>Recap</Text>
            </View>
            <Text style={styles.cardDescription}>
              A quick glance at some of the sessions we’ve hosted. This screen can
              grow into a full archive later.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {pastMeetups.map((meetup) => (
                <View key={meetup.id} style={styles.meetupCard}>
                  <Text style={styles.meetupDate}>{meetup.date}</Text>
                  <Text style={styles.meetupTitle}>{meetup.title}</Text>
                  <Text style={styles.meetupTag}>{meetup.tag}</Text>
                  <Text style={styles.meetupHighlight}>{meetup.highlight}</Text>
                </View>
              ))}
            </ScrollView>
          </View>

          {/* TEAM CARD */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons name="people-outline" size={18} color="#f28500" />
                <Text style={styles.cardTitle}>Get to Know the Team</Text>
              </View>
              <Text style={styles.pill}>Team</Text>
            </View>
            <Text style={styles.cardDescription}>
              The Software Club is built by students for students. Here’s how our
              community is structured — later we can plug in real photos & bios.
            </Text>

            {teamMembers.map((member) => (
              <View key={member.id} style={styles.teamRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{member.initials}</Text>
                </View>
                <View style={styles.teamInfo}>
                  <Text style={styles.teamName}>{member.name}</Text>
                  <Text style={styles.teamRole}>{member.role}</Text>
                  <Text style={styles.teamFocus}>{member.focus}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* RESOURCES CARD */}
          <View style={[styles.card, { marginBottom: 24 }]}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <AntDesign name="folderopen" size={18} color="#f28500" />
                <Text style={styles.cardTitle}>Club Resources</Text>
              </View>
              <Text style={styles.pill}>Docs</Text>
            </View>
            <Text style={styles.cardDescription}>
              Slides, posters, checklists and templates that we use for our events
              can live here. For now this is a preview section.
            </Text>

            <View style={styles.resourceRow}>
              <Ionicons name="document-text-outline" size={20} color="#8991fa" />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.resourceTitle}>
                  Event Posters & Social Media Kits
                </Text>
                <Text style={styles.resourceSubtitle}>
                  Store them in frontend/assets/clubresources and later we can
                  render them as a gallery.
                </Text>
              </View>
            </View>

            <View style={styles.resourceRow}>
              <Ionicons name="clipboard-outline" size={20} color="#8991fa" />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.resourceTitle}>
                  Meeting Notes & Agendas
                </Text>
                <Text style={styles.resourceSubtitle}>
                  Recaps of sessions, links, and follow-up tasks for members.
                </Text>
              </View>
            </View>

            {/* TODO: Gallery de recursos con imágenes reales del folder
               <ScrollView horizontal>
                 <Image source={require('../assets/clubresources/your-file.png')} />
               </ScrollView>
            */}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default CommunityScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0b0b0f',
  },
  container: {
    flex: 1,
    backgroundColor: '#0b0b0f',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  screenTitle: {
    fontSize: 22,
    fontFamily: 'SpaceMono-Bold',
    color: '#e5e5e5',
    letterSpacing: 0.6,
  },
  screenSubtitle: {
    marginTop: 4,
    fontSize: 12,
    fontFamily: 'Helvetica',
    color: '#b3b3b3',
    maxWidth: '88%',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3c49f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    marginLeft: 6,
    fontSize: 15,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
  },
  cardDescription: {
    fontSize: 12,
    fontFamily: 'Helvetica',
    color: '#cfcfcf',
    marginTop: 4,
    marginBottom: 10,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 10,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
    backgroundColor: '#3c49f6',
  },
  // Social
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#202020',
  },
  socialLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 10,
  },
  socialLabel: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
  },
  socialHandle: {
    fontSize: 12,
    fontFamily: 'Helvetica',
    color: '#8991fa',
  },
  socialButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 10,
    borderRadius: 12,
    backgroundColor: '#f28500',
  },
  socialButtonText: {
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
    color: '#1a1a1a',
  },
  // Meetups
  horizontalList: {
    paddingVertical: 4,
  },
  meetupCard: {
    width: 200,
    padding: 10,
    marginRight: 10,
    borderRadius: 14,
    backgroundColor: '#202020',
    borderWidth: 1,
    borderColor: '#8991fa33',
  },
  meetupDate: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#b3b3b3',
    marginBottom: 4,
  },
  meetupTitle: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
    marginBottom: 4,
  },
  meetupTag: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#f28500',
    marginBottom: 4,
  },
  meetupHighlight: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#cfcfcf',
  },
  // Team
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#3c49f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 16,
    fontFamily: 'SpaceMono-Bold',
    color: '#e5e5e5',
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
  },
  teamRole: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#8991fa',
  },
  teamFocus: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#cfcfcf',
    marginTop: 2,
  },
  // Resources
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
  },
  resourceTitle: {
    fontSize: 12,
    fontFamily: 'Roboto-Medium',
    color: '#e5e5e5',
  },
  resourceSubtitle: {
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: '#cfcfcf',
    marginTop: 2,
  },
});
