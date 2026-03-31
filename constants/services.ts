import { Service } from '@/types';

export const SERVICES: Service[] = [
  {
    id: 'spinal-adjustment',
    name: 'Spinal Adjustment',
    duration: 45,
    description: 'Full spinal evaluation and adjustment for optimal alignment',
    icon: '🦴',
  },
  {
    id: 'deep-tissue',
    name: 'Deep Tissue Massage',
    duration: 60,
    description: 'Targeted muscle tension relief and deep recovery',
    icon: '💆',
  },
  {
    id: 'posture-correction',
    name: 'Posture Correction',
    duration: 30,
    description: 'Assessment and corrective exercises for posture issues',
    icon: '🧍',
  },
  {
    id: 'sports-recovery',
    name: 'Sports Recovery',
    duration: 60,
    description: 'Specialized care for athletic performance and injury recovery',
    icon: '⚡',
  },
  {
    id: 'cervical-care',
    name: 'Cervical Care',
    duration: 30,
    description: 'Focused neck and cervical spine treatment',
    icon: '🔄',
  },
  {
    id: 'online-coaching',
    name: 'Online Coaching',
    duration: 30,
    description: 'Virtual health coaching session with Dr. Tonymon',
    icon: '💻',
  },
];

export const TIME_SLOTS = [
  '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '1:00 PM', '1:30 PM',
  '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
  '4:00 PM', '4:30 PM',
];
