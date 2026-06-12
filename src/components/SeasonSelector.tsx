import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, ScrollView, Platform, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useLeague } from '../context/LeagueContext';
import { IconSymbol } from '@/components/ui/icon-symbol';

const { width, height } = Dimensions.get('window');

export const SeasonSelector: React.FC = () => {
  const { currentSeason, history, viewedSeasonId, setViewedSeasonId } = useLeague();
  const [isOpen, setIsOpen] = useState(false);
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(viewedSeasonId);

  useEffect(() => {
    setLocalSelectedId(viewedSeasonId);
  }, [viewedSeasonId, isOpen]);

  const selectedSeasonName = viewedSeasonId 
    ? history.find(s => s.id === viewedSeasonId)?.name || currentSeason
    : currentSeason;

  const handleSave = () => {
    setViewedSeasonId(localSelectedId);
    setIsOpen(false);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.triggerButton} 
        onPress={() => setIsOpen(true)}
        activeOpacity={0.8}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.triggerValue}>{selectedSeasonName}</Text>
        <IconSymbol name="chevron.down" size={14} color="#A855F7" style={styles.chevron} />
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={styles.modalBg}>
          {/* Main Content Area */}
          <View style={styles.contentArea}>
            {/* Header Banner */}
            <LinearGradient
                colors={['#A855F7', '#7C3AED', '#22D3EE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerBanner}
            >
                <TouchableOpacity style={styles.closeBtn} onPress={() => setIsOpen(false)}>
                    <IconSymbol name="xmark" size={20} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Season</Text>
                <View style={styles.headerValueRow}>
                    <Text style={styles.headerValue}>{selectedSeasonName}</Text>
                </View>
            </LinearGradient>

            <View style={styles.selectionBody}>
                <View style={styles.handleContainer}>
                    <View style={styles.handle} />
                </View>
                
                <Text style={styles.listTitle}>Season</Text>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {/* Current Season */}
                    <TouchableOpacity 
                        style={styles.listItem}
                        onPress={() => setLocalSelectedId(null)}
                        activeOpacity={0.7}
                    >
                        <Text style={[styles.itemName, localSelectedId === null && styles.itemNameActive]}>
                            {currentSeason}
                        </Text>
                        <View style={styles.radioContainer}>
                            <View style={[styles.radioOuter, localSelectedId === null && styles.radioOuterActive]}>
                                {localSelectedId === null && <View style={styles.radioInner} />}
                            </View>
                        </View>
                    </TouchableOpacity>

                    {/* History */}
                    {history.map((season) => (
                        <TouchableOpacity 
                            key={season.id}
                            style={styles.listItem}
                            onPress={() => setLocalSelectedId(season.id)}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.itemName, localSelectedId === season.id && styles.itemNameActive]}>
                                {season.name}
                            </Text>
                            <View style={styles.radioContainer}>
                                <View style={[styles.radioOuter, localSelectedId === season.id && styles.radioOuterActive]}>
                                    {localSelectedId === season.id && <View style={styles.radioInner} />}
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Save Button */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveBtnText}>Save</Text>
                    </TouchableOpacity>
                </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  triggerButton: {
    backgroundColor: 'rgba(168, 85, 247, 0.12)', // Faint but visible brand tint
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 2,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.1)',
  },
  triggerValue: {
    fontSize: 12,
    color: '#A855F7', 
    fontWeight: '800',
    marginRight: 4,
  },
  chevron: {
    marginTop: 0,
  },

  // Modal Styles
  modalBg: {
    flex: 1,
    backgroundColor: '#F5F0FA', // Light lavender consistent with app background
  },
  contentArea: {
      flex: 1,
  },
  headerBanner: {
      height: height * 0.22, 
      padding: 25,
      paddingTop: Platform.OS === 'ios' ? 60 : 40,
      justifyContent: 'flex-start',
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
  },
  closeBtn: {
      position: 'absolute',
      right: 20,
      top: Platform.OS === 'ios' ? 60 : 40,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
  },
  headerTitle: {
      color: '#FFF',
      fontSize: 28,
      fontWeight: '900',
      marginBottom: 8,
      letterSpacing: -0.5,
  },
  headerValueRow: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  headerValue: {
      color: 'rgba(255,255,255,0.9)',
      fontSize: 16,
      fontWeight: '700',
      marginRight: 10,
  },

  selectionBody: {
      flex: 1,
      marginTop: 20,
  },
  handleContainer: {
      alignItems: 'center',
      paddingVertical: 10,
  },
  handle: {
      width: 40,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: 'rgba(0,0,0,0.05)',
  },
  listTitle: {
      color: '#111827',
      fontSize: 24,
      fontWeight: '900',
      paddingHorizontal: 25,
      marginTop: 20,
      marginBottom: 20,
      letterSpacing: -0.5,
  },
  scrollContent: {
      paddingHorizontal: 25,
      paddingBottom: 120,
  },
  listItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 20,
      backgroundColor: '#FFF',
      paddingHorizontal: 20,
      borderRadius: 20,
      marginBottom: 12,
      shadowColor: '#A855F7',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
  },
  itemName: {
      color: '#111827',
      fontSize: 18,
      fontWeight: '700',
  },
  itemNameActive: {
      color: '#A855F7',
      fontWeight: '800',
  },
  radioContainer: {
      width: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
  },
  radioOuter: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
  },
  radioOuterActive: {
      borderColor: '#A855F7',
  },
  radioInner: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: '#A855F7',
  },

  footer: {
      position: 'absolute',
      bottom: Platform.OS === 'ios' ? 40 : 30,
      left: 0,
      right: 0,
      paddingHorizontal: 25,
  },
  saveBtn: {
      backgroundColor: '#A855F7',
      height: 60,
      borderRadius: 30,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#A855F7',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 15,
      elevation: 8,
  },
  saveBtnText: {
      color: '#FFF',
      fontSize: 18,
      fontWeight: '800',
      letterSpacing: 0.5,
  }
});
