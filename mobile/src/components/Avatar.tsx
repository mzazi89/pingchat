import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

interface AvatarProps {
  name: string;
  color: string;
  size?: number;
  isGroup?: boolean;
  isOnline?: boolean;
}

function getInitials(name: string): string {
  const parts = (name || '?').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  color,
  size = 48,
  isGroup = false,
  isOnline = false,
}) => {
  const dotSize = Math.max(10, Math.round(size * 0.26));

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color || Colors.primary,
          },
        ]}
      >
        {isGroup ? (
          <Ionicons name="people" size={Math.round(size * 0.52)} color="#FFFFFF" />
        ) : (
          <Text style={[styles.initials, { fontSize: Math.round(size * 0.37) }]}>
            {getInitials(name)}
          </Text>
        )}
      </View>

      {isOnline && !isGroup && (
        <View
          style={[
            styles.onlineDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: Colors.online,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
