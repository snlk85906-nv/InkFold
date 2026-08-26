// ============================================
// ANNOUNCEMENT BAR CONFIGURATION
// ============================================
// Customize the announcement bar settings here

export interface Announcement {
  id: string;
  text: string;
  linkText?: string;
  linkUrl?: string;
  icon?: string; // emoji or icon name
  backgroundColor?: string;
  backgroundGradient?: [string, string];
  textColor?: string;
}

export interface AnnouncementBarConfig {
  // Enable/disable the announcement bar
  enabled: boolean;
  
  // Allow users to close the bar
  closable: boolean;
  
  // Remember closed state in localStorage
  rememberClosed: boolean;
  
  // Announcements to display
  announcements: Announcement[];
  
  // Rotation settings
  rotation: {
    enabled: boolean;
    interval: number; // milliseconds
    pauseOnHover: boolean;
    showDots: boolean;
    showArrows: boolean;
    animationType: 'slide' | 'fade';
  };
  
  // Styling
  styling: {
    height: string;
    mobileHeight: string;
    fontSize: string;
    mobileFontSize: string;
    fontWeight: string;
    padding: string;
    mobilePadding: string;
    zIndex: number;
  };
  
  // Mobile specific settings
  mobile: {
    hideArrows: boolean;
    hideIcon: boolean;
    hideLinkText: boolean;
    truncateText: boolean;
    maxTextLength: number;
  };
}

export const announcementConfig: AnnouncementBarConfig = {
  enabled: true,
  closable: true,
  rememberClosed: true,
  
  announcements: [
    {
      id: 'promo-1',
      icon: '🔥',
      text: 'Flash Sale! Get 50% OFF today only',
      linkText: 'Shop Now',
      linkUrl: '#product',
      backgroundGradient: ['#667eea', '#764ba2'],
      textColor: '#ffffff',
    },
    {
      id: 'promo-2',
      icon: '🚚',
      text: 'Free Shipping on All Orders',
      linkText: 'Learn More',
      linkUrl: '#shipping',
      backgroundGradient: ['#11998e', '#38ef7d'],
      textColor: '#ffffff',
    },
    {
      id: 'promo-3',
      icon: '⭐',
      text: 'Rated 4.9/5 by 5000+ Customers',
      linkText: 'See Reviews',
      linkUrl: '#reviews',
      backgroundGradient: ['#fc4a1a', '#f7b733'],
      textColor: '#ffffff',
    },
  ],
  
  rotation: {
    enabled: true,
    interval: 5000,
    pauseOnHover: true,
    showDots: true,
    showArrows: true,
    animationType: 'fade',
  },
  
  styling: {
    height: '44px',
    mobileHeight: '38px',
    fontSize: '14px',
    mobileFontSize: '12px',
    fontWeight: '500',
    padding: '10px 20px',
    mobilePadding: '8px 12px',
    zIndex: 1000,
  },
  
  mobile: {
    hideArrows: true,
    hideIcon: false,
    hideLinkText: false,
    truncateText: true,
    maxTextLength: 35,
  },
};

// Helper functions to customize announcements dynamically
export const getAnnouncementById = (id: string): Announcement | undefined => {
  return announcementConfig.announcements.find(a => a.id === id);
};

export const updateAnnouncement = (id: string, updates: Partial<Announcement>): void => {
  const index = announcementConfig.announcements.findIndex(a => a.id === id);
  if (index !== -1) {
    announcementConfig.announcements[index] = {
      ...announcementConfig.announcements[index],
      ...updates,
    };
  }
};

export const addAnnouncement = (announcement: Announcement): void => {
  announcementConfig.announcements.push(announcement);
};

export const removeAnnouncement = (id: string): void => {
  const index = announcementConfig.announcements.findIndex(a => a.id === id);
  if (index !== -1) {
    announcementConfig.announcements.splice(index, 1);
  }
};

export const setRotationEnabled = (enabled: boolean): void => {
  announcementConfig.rotation.enabled = enabled;
};

export const setRotationInterval = (interval: number): void => {
  announcementConfig.rotation.interval = interval;
};

export default announcementConfig;
