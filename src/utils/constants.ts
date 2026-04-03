export const CLASS_COLORS: Record<string, string> = {
  school_ahead: '#FF6B6B',
  safe_speed_limit: '#4ECDC4',
  children_crossing: '#45B7D1',
  zebra_crossing: '#96CEB4',
  stop: '#FF4757',
  school_zone: '#FFA502',
  speed_hump: '#2ED573',
  speed_hump_sign: '#1E90FF',
  pedestrian_crossing_sign: '#FF6348',
  foot_path: '#7BED9F',
  no_parking: '#FF4500',
  no_stopping_or_standing: '#B8860B',
  restriction_end: '#9B59B6',
  no_horn_sign: '#E84393',
  school_bus_stop: '#F9CA24',
};

export const ALL_CLASSES = [
  'school_ahead',
  'safe_speed_limit',
  'children_crossing',
  'zebra_crossing',
  'stop',
  'school_zone',
  'speed_hump',
  'speed_hump_sign',
  'pedestrian_crossing_sign',
  'foot_path',
  'no_parking',
  'no_stopping_or_standing',
  'restriction_end',
  'no_horn_sign',
  'school_bus_stop',
];

export const CLASS_WEIGHTS: Record<string, number> = {
  school_ahead: 10,
  safe_speed_limit: 8,
  children_crossing: 9,
  zebra_crossing: 8,
  stop: 7,
  school_zone: 10,
  speed_hump: 6,
  speed_hump_sign: 6,
  pedestrian_crossing_sign: 7,
  foot_path: 5,
  no_parking: 4,
  no_stopping_or_standing: 4,
  restriction_end: 3,
  no_horn_sign: 3,
  school_bus_stop: 5,
};

export const formatClassName = (className: string): string => {
  return className
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const getScoreColor = (score: number): string => {
  if (score >= 7.0) return '#2ED573';
  if (score >= 5.0) return '#FFA502';
  return '#FF4757';
};

export const getPassFailStatus = (score: number): string => {
  if (score >= 7.0) return 'PASS';
  if (score >= 5.0) return 'MARGINAL';
  return 'FAIL';
};
