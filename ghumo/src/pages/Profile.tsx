import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import { listMyPhotos, uploadPhoto, getUserInteractions, type UserPhoto, isLoggedIn } from '@/lib/api';
import { API_BASE } from '@/lib/api';

const Profile: React.FC = () => {
  const { state, actions } = useApp();
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);
  const [userData, setUserData] = useState({
    name: state.user.name,
    email: state.user.email,
    phone: '+91 98765 43210',
    bio: 'Travel enthusiast and adventure seeker',
    location: 'Mumbai, India',
    joinDate: '2023-01-15',
    avatar: state.user.avatar,
    banner: state.user.banner || ''
  });

  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoLocation, setPhotoLocation] = useState('');
  const [photoHashtags, setPhotoHashtags] = useState('');
  const [photoSubmitIG, setPhotoSubmitIG] = useState(false);
  const [photoConsent, setPhotoConsent] = useState(false);

  const [interactionsData, setInteractionsData] = useState<any>(null);
  const [loadingInteractions, setLoadingInteractions] = useState(false);

  useEffect(() => {
    // Load user's photos and interactions if token present
    (async () => {
      try {
        const items = await listMyPhotos();
        setPhotos(items);
      } catch {}
      if (isLoggedIn()) {
        try {
          setLoadingInteractions(true);
          const data = await getUserInteractions();
          setInteractionsData(data);
        } catch {} finally {
          setLoadingInteractions(false);
        }
      }
    })();
  }, []);

  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: true,
    travelAlerts: true,
    newsletter: false,
    currency: 'INR',
    language: 'English',
    timezone: 'Asia/Kolkata'
  });

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: 'fas fa-user' },
    { id: 'personalization', label: 'AI Personalization & History', icon: 'fas fa-brain' },
    { id: 'preferences', label: 'Preferences', icon: 'fas fa-heart' },
    { id: 'security', label: 'Security', icon: 'fas fa-shield-alt' },
    { id: 'notifications', label: 'Notifications', icon: 'fas fa-bell' }
  ];

  const handleSave = () => {
    // Persist updated basic fields including avatar and banner
    actions.setUser({
      name: userData.name,
      email: userData.email,
      avatar: userData.avatar || state.user.avatar,
      type: state.user.type,
      banner: userData.banner || state.user.banner,
    });
    setIsEditing(false);
    toast.success('Profile updated successfully!');
  };

  const handleCancel = () => {
    setUserData({
      name: state.user.name,
      email: state.user.email,
      phone: '+91 98765 43210',
      bio: 'Travel enthusiast and adventure seeker',
      location: 'Mumbai, India',
      joinDate: '2023-01-15',
      avatar: state.user.avatar,
      banner: state.user.banner || ''
    });
    setIsEditing(false);
  };

  const onAvatarPick = (file: File) => {
    const url = URL.createObjectURL(file);
    setUserData({ ...userData, avatar: url });
  };

  const onBannerPick = (file: File) => {
    const url = URL.createObjectURL(file);
    setUserData({ ...userData, banner: url });
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'personal':
        return (
          <div className="space-y-6">
            {/* Banner */}
            <div className="relative rounded-xl overflow-hidden glass-card p-0">
              <div className="h-36 md:h-44 w-full bg-white/5">
                {userData.banner ? (
                  <img src={userData.banner} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-primary/30 to-secondary/30" />
                )}
              </div>

            {/* My Travel Photos */}
            <div className="glass-card p-6">
              <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center">
                <i className="fas fa-images text-primary mr-2"></i>
                My Travel Photos
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-1">
                  <div className="space-y-3">
                    <label className="block text-sm">Upload Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="w-full text-sm"
                    />
                    <input
                      placeholder="Caption"
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Location (optional)"
                      value={photoLocation}
                      onChange={(e) => setPhotoLocation(e.target.value)}
                      className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Hashtags (comma separated)"
                      value={photoHashtags}
                      onChange={(e) => setPhotoHashtags(e.target.value)}
                      className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                    />
                    <label className="flex items-center space-x-2 text-sm">
                      <input type="checkbox" checked={photoSubmitIG} onChange={(e) => setPhotoSubmitIG(e.target.checked)} />
                      <span>Submit to GhumoO Instagram</span>
                    </label>
                    <label className="flex items-start space-x-2 text-xs text-muted-foreground">
                      <input type="checkbox" checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} />
                      <span>I own the rights and consent to feature my photo on GhumoO social media and apps.</span>
                    </label>
                    <button
                      disabled={!photoFile || uploading || !photoConsent}
                      className="w-full px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
                      onClick={async () => {
                        if (!photoFile) return;
                        setUploading(true);
                        try {
                          const created = await uploadPhoto({
                            file: photoFile,
                            caption: photoCaption.trim() || undefined,
                            location: photoLocation.trim() || undefined,
                            hashtags: photoHashtags.trim() || undefined,
                            submit_to_ig: photoSubmitIG,
                            consent: true,
                          });
                          setPhotos([created, ...photos]);
                          setPhotoFile(null);
                          setPhotoCaption('');
                          setPhotoLocation('');
                          setPhotoHashtags('');
                          setPhotoSubmitIG(false);
                          setPhotoConsent(false);
                          toast.success('Photo uploaded');
                        } catch (e: any) {
                          toast.error(e?.message || 'Upload failed');
                        } finally {
                          setUploading(false);
                        }
                      }}
                    >
                      {uploading ? 'Uploading…' : 'Upload'}
                    </button>
                  </div>
                </div>
                <div className="md:col-span-3">
                  {photos.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No photos yet. Upload your first travel photo!</div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {photos.map((p) => (
                        <div key={p.id} className="rounded-lg overflow-hidden border border-white/10">
                          <img src={`${API_BASE}${p.url}`} alt={p.caption || 'photo'} className="w-full h-36 object-cover" />
                          <div className="p-2 text-xs">
                            {p.caption && <div className="text-foreground line-clamp-1">{p.caption}</div>}
                            <div className="flex justify-between items-center mt-1 text-muted-foreground">
                              <span className="uppercase text-[10px] bg-white/10 px-2 py-0.5 rounded-full">{p.status}</span>
                              {p.submit_to_ig && <span className="text-[10px]">IG</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
              <div className="absolute top-2 right-2">
                <label className="px-3 py-1.5 rounded-md btn-glass text-xs cursor-pointer">
                  <i className="fas fa-image mr-2" /> Change banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onBannerPick(f);
                    }}
                    disabled={!isEditing}
                  />
                </label>
              </div>
            </div>

            {/* Profile Header */}
            <div className="flex items-center space-x-6 p-6 glass-card">
              <div className="relative">
                <img
                  src={userData.avatar}
                  alt="Profile"
                  className="w-24 h-24 rounded-full border-4 border-primary/50"
                />
                <label className="absolute bottom-0 right-0 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm hover:bg-primary/80 transition-colors cursor-pointer">
                  <i className="fas fa-camera"></i>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onAvatarPick(f);
                    }}
                    disabled={!isEditing}
                  />
                </label>
              </div>
              
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-foreground">{userData.name}</h2>
                <p className="text-primary font-medium">{state.user.type}</p>
                <p className="text-muted-foreground">
                  Member since {new Date(userData.joinDate).toLocaleDateString()}
                </p>
              </div>

              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`btn-glass px-4 py-2 ${isEditing ? 'bg-primary/20 text-primary' : ''}`}
              >
                <i className="fas fa-edit mr-2"></i>
                {isEditing ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {/* Personal Information Form */}
            <div className="glass-card p-6">
              <h3 className="text-xl font-semibold text-foreground mb-6">Personal Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={userData.name}
                    onChange={(e) => setUserData({...userData, name: e.target.value})}
                    disabled={!isEditing}
                    className={`input-glass w-full ${!isEditing ? 'opacity-60' : ''}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={userData.email}
                    onChange={(e) => setUserData({...userData, email: e.target.value})}
                    disabled={!isEditing}
                    className={`input-glass w-full ${!isEditing ? 'opacity-60' : ''}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={userData.phone}
                    onChange={(e) => setUserData({...userData, phone: e.target.value})}
                    disabled={!isEditing}
                    className={`input-glass w-full ${!isEditing ? 'opacity-60' : ''}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Location
                  </label>
                  <input
                    type="text"
                    value={userData.location}
                    onChange={(e) => setUserData({...userData, location: e.target.value})}
                    disabled={!isEditing}
                    className={`input-glass w-full ${!isEditing ? 'opacity-60' : ''}`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Bio
                  </label>
                  <textarea
                    value={userData.bio}
                    onChange={(e) => setUserData({...userData, bio: e.target.value})}
                    disabled={!isEditing}
                    rows={3}
                    className={`input-glass w-full resize-none ${!isEditing ? 'opacity-60' : ''}`}
                    placeholder="Tell us about yourself..."
                  />
                </div>
              </div>

              {isEditing && (
                <div className="flex space-x-4 mt-6 pt-6 border-t border-white/10">
                  <button
                    onClick={handleSave}
                    className="btn-travel px-6 py-2"
                  >
                    <i className="fas fa-save mr-2"></i>
                    Save Changes
                  </button>
                  <button
                    onClick={handleCancel}
                    className="btn-glass px-6 py-2"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        );

      case 'preferences':
        return (
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold text-foreground mb-6">Travel Preferences</h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Preferred Currency
                </label>
                <select
                  value={preferences.currency}
                  onChange={(e) => setPreferences({...preferences, currency: e.target.value})}
                  className="input-glass w-full md:w-auto"
                >
                  <option value="INR">Indian Rupee (₹)</option>
                  <option value="USD">US Dollar ($)</option>
                  <option value="EUR">Euro (€)</option>
                  <option value="GBP">British Pound (£)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Language
                </label>
                <select
                  value={preferences.language}
                  onChange={(e) => setPreferences({...preferences, language: e.target.value})}
                  className="input-glass w-full md:w-auto"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Timezone
                </label>
                <select
                  value={preferences.timezone}
                  onChange={(e) => setPreferences({...preferences, timezone: e.target.value})}
                  className="input-glass w-full md:w-auto"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                </select>
              </div>

              <div>
                <h4 className="text-lg font-medium text-foreground mb-4">Travel Interests</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {state.preferences.map((interest) => (
                    <div
                      key={interest}
                      className="flex items-center p-3 glass-card"
                    >
                      <i className="fas fa-heart text-primary mr-2"></i>
                      <span className="text-foreground">{interest}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold text-foreground mb-6">Security Settings</h3>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 border border-white/10 rounded-lg">
                <div>
                  <h4 className="text-foreground font-medium">Two-Factor Authentication</h4>
                  <p className="text-muted-foreground text-sm">Add an extra layer of security to your account</p>
                </div>
                <button className="btn-travel px-4 py-2">
                  Enable
                </button>
              </div>

              <div className="flex items-center justify-between p-4 border border-white/10 rounded-lg">
                <div>
                  <h4 className="text-foreground font-medium">Login Activity</h4>
                  <p className="text-muted-foreground text-sm">View recent login activity</p>
                </div>
                <button className="btn-glass px-4 py-2">
                  View Activity
                </button>
              </div>

              <div className="flex items-center justify-between p-4 border border-white/10 rounded-lg">
                <div>
                  <h4 className="text-foreground font-medium">Change Password</h4>
                  <p className="text-muted-foreground text-sm">Update your account password</p>
                </div>
                <button className="btn-glass px-4 py-2">
                  Change
                </button>
              </div>

              <div className="flex items-center justify-between p-4 border border-destructive/30 rounded-lg bg-destructive/10">
                <div>
                  <h4 className="text-destructive font-medium">Delete Account</h4>
                  <p className="text-muted-foreground text-sm">Permanently delete your account and data</p>
                </div>
                <button className="px-4 py-2 bg-destructive/20 text-destructive rounded-lg hover:bg-destructive/30 transition-colors">
                  Delete
                </button>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold text-foreground mb-6">Notification Preferences</h3>
            
            <div className="space-y-6">
              {[
                { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive email updates about your trips' },
                { key: 'pushNotifications', label: 'Push Notifications', desc: 'Get push notifications on your device' },
                { key: 'travelAlerts', label: 'Travel Alerts', desc: 'Important updates about your destinations' },
                { key: 'newsletter', label: 'Newsletter', desc: 'Monthly travel tips and destination guides' }
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between p-4 border border-white/10 rounded-lg">
                  <div>
                    <h4 className="text-foreground font-medium">{item.label}</h4>
                    <p className="text-muted-foreground text-sm">{item.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences[item.key as keyof typeof preferences] as boolean}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        [item.key]: e.target.checked
                      })}
                      className="sr-only peer"
                    />
                    <div className="relative w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              ))}
            </div>
          </div>
        );

      case 'personalization':
        return (
          <div className="space-y-6">
            {/* Telemetry Overview Cards */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                    <i className="fas fa-brain text-primary" />
                    <span>Real AI Personalization Profile</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Your recommendations are dynamically ranked using actual destination views and saves
                  </p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                  <i className="fas fa-check-circle mr-1" />
                  Active Model
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <span className="text-xs text-muted-foreground block mb-1">Total Events</span>
                  <strong className="text-2xl font-black text-foreground">
                    {interactionsData?.total_interactions || 0}
                  </strong>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <span className="text-xs text-muted-foreground block mb-1">Destinations Saved</span>
                  <strong className="text-2xl font-black text-primary">
                    {interactionsData?.save_count || 0}
                  </strong>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <span className="text-xs text-muted-foreground block mb-1">Places Viewed</span>
                  <strong className="text-2xl font-black text-blue-400">
                    {interactionsData?.view_count || 0}
                  </strong>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
                  <span className="text-xs text-muted-foreground block mb-1">Trips Created</span>
                  <strong className="text-2xl font-black text-emerald-400">
                    {state.trips?.length || 0}
                  </strong>
                </div>
              </div>
            </div>

            {/* Travel History Tags */}
            <div className="glass-card p-6">
              <h4 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                <i className="fas fa-tags text-primary" />
                <span>Extracted Travel Interests</span>
              </h4>
              <p className="text-xs text-muted-foreground mb-4">
                These tags are used in our TF-IDF embedding space to match destinations matching your mood.
              </p>
              <div className="flex flex-wrap gap-2">
                {state.historyTags.length > 0 ? (
                  state.historyTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/25 capitalize"
                    >
                      #{tag}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No history tags yet. Explore destinations or plan trips to build your profile!
                  </span>
                )}
              </div>
            </div>

            {/* Saved Destinations List */}
            <div className="glass-card p-6">
              <h4 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                <i className="fas fa-heart text-red-400" />
                <span>Saved Destinations ({interactionsData?.saved_places?.length || 0})</span>
              </h4>
              {interactionsData?.saved_places && interactionsData.saved_places.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {interactionsData.saved_places.map((place: any, pIdx: number) => (
                    <div
                      key={pIdx}
                      className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-foreground text-sm">{place.placeName}</div>
                        <div className="text-[11px] text-muted-foreground">
                          Saved on {new Date(place.savedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Link
                        to="/trip-planner"
                        state={{ destination: place.placeName }}
                        className="btn-travel px-3 py-1 text-xs rounded-lg font-semibold"
                      >
                        Plan Trip
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  You haven't saved any destinations yet. Visit Explore Destinations to save your favorites!
                </p>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 md:mb-10"
        >
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-primary/20 via-card/70 to-secondary/15 p-6 md:p-8 backdrop-blur">
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_40%)]" />
            <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-2">
                  Profile Settings
                </h1>
                <p className="text-base md:text-lg text-muted-foreground">
                  Manage your account, trip style, and privacy settings.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full border border-primary/40 overflow-hidden">
                  <img src={userData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">{userData.name}</div>
                  <div className="text-xs text-muted-foreground">{state.user.type}</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-4 sticky top-24 border border-white/10"
            >
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all text-left ${
                      activeTab === tab.id
                        ? 'bg-primary/20 text-primary border border-primary/30 shadow-[0_0_0_1px_rgba(255,255,255,0.05)]'
                        : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <i className={`${tab.icon} w-5`}></i>
                    <span className="font-medium">{tab.label}</span>
                  </button>
                ))}
              </nav>
            </motion.div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl"
            >
              {renderTabContent()}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;