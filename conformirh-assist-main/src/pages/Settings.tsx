import { Icon } from '@/components/ui/icon';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAIPreferences } from '@/hooks/useAIPreferences';
import { useCompany } from '@/hooks/useCompany';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CompanySelector } from '@/components/CompanySelector';

import { AIPersonalizationSettings } from '@/components/AIPersonalizationSettings';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { InterfaceLanguage, ThemePresetName } from '@/lib/ui-preferences';
import { applyLanguage, saveUserLanguage } from '@/lib/language';
import {
  applyThemeColor,
  BRAND_DEFAULT_COLOR,
  BRAND_DEFAULT_PRESET,
  THEME_PRESETS,
  saveUserTheme,
} from '@/lib/theme';
import { useTranslation } from 'react-i18next';
import { findCompanyByProfileId } from '@/lib/company-utils';

const AVATAR_ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;

/** Déduit le Content-Type à partir de file.type ou de l'extension (navigateurs capricieux). */
function normalizeAvatarContentType(file: File): string {
  const raw = file.type?.trim().toLowerCase();
  if (raw === 'image/jpg' || raw === 'image/jpeg') return 'image/jpeg';
  if (raw && AVATAR_ALLOWED_MIMES.includes(raw as (typeof AVATAR_ALLOWED_MIMES)[number])) return raw;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  return map[ext] || '';
}

function normalizeThemePreset(input: unknown): ThemePresetName {
  const value = String(input || '').trim().toUpperCase();
  const allowed: ThemePresetName[] = ['BLEU', 'ROSE', 'VIOLET', 'VERT', 'ORANGE', 'NOIR', 'GRIS', 'PERSO'];
  if (allowed.includes(value as ThemePresetName)) return value as ThemePresetName;
  const map: Record<string, ThemePresetName> = {
    BLUE: 'BLEU',
    ROSE: 'ROSE',
    VIOLET: 'VIOLET',
    GREEN: 'VERT',
    ORANGE: 'ORANGE',
    BLACK: 'NOIR',
    SLATE: 'GRIS',
    CUSTOM: 'PERSO',
  };
  return map[value] || 'NOIR';
}

function formatSupabaseWriteError(err: unknown): string {
  const e = err as { message?: string; details?: string; hint?: string; code?: string };
  const parts = [e.message, e.details, e.hint, e.code].filter(Boolean);
  return parts.length ? parts.join(' — ') : 'Erreur inconnue';
}

export function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeCompany, activeCompanyId, companies, deleteCompany } = useCompany();
  const preferencesCompanyId =
    findCompanyByProfileId(companies, activeCompanyId)?.id ?? activeCompanyId ?? null;
  const { preferences, updatePreferences } = useAIPreferences(preferencesCompanyId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [apiKey, setApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    job_title: '',
    phone: '',
    avatar_path: '',
    avatar_url: '',
  });
  const [selectedLanguage, setSelectedLanguage] = useState<InterfaceLanguage>('fr_qc');
  const [selectedTheme, setSelectedTheme] = useState<ThemePresetName>('NOIR');
  const [themeColor, setThemeColor] = useState<string>(BRAND_DEFAULT_COLOR);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorOtp, setTwoFactorOtp] = useState('');
  const [showTwoFactorOtp, setShowTwoFactorOtp] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const customColorInputRef = useRef<HTMLInputElement | null>(null);

  const isMissingProfileColumnsError = (err: any) => {
    const code = String(err?.code || '');
    const message = String(err?.message || '').toLowerCase();
    return (
      code === '42703' ||
      message.includes('column') ||
      message.includes('interface_language') ||
      message.includes('theme_preset') ||
      message.includes('theme_color') ||
      message.includes('avatar_url')
    );
  };

  const persistFallbackUiPrefs = async (updates: { language?: InterfaceLanguage; themeColor?: string }) => {
    if (!user) return;
    await supabase.from('user_ai_preferences').upsert(
      {
        user_id: user.id,
        company_id: preferencesCompanyId ?? null,
        ...(updates.language ? { language: updates.language } : {}),
        ...(updates.themeColor ? { theme_color: updates.themeColor } : {}),
        updated_at: new Date().toISOString(),
      } as any,
      { onConflict: 'user_id,company_id' }
    );
    await queryClient.invalidateQueries({ queryKey: ['ai-preferences'] });
    const now = new Date().toISOString();
    queryClient.setQueryData(['user-profile', user.id], (prev: Record<string, unknown> | undefined) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...(updates.language ? { interface_language: updates.language } : {}),
        ...(updates.themeColor ? { theme_color: updates.themeColor } : {}),
        updated_at: now,
      };
    });
  };

  const { data: profileData } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, job_title, phone, avatar_path, avatar_url, updated_at, interface_language, theme_color, theme_preset, two_factor_enabled')
        .eq('id', user.id)
        .maybeSingle();
      if (error) {
        if (!isMissingProfileColumnsError(error)) throw error;
        const { data: fallbackData } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, job_title, phone, avatar_path, updated_at')
          .eq('id', user.id)
          .maybeSingle();
        return {
          ...(fallbackData || {}),
          interface_language:
            (user?.id && localStorage.getItem(`conformirh_lang_${user.id}`)) || 'fr_qc',
          theme_color: localStorage.getItem(`conformirh_theme_color_${user.id}`) || BRAND_DEFAULT_COLOR,
          theme_preset: localStorage.getItem(`conformirh_theme_preset_${user.id}`) || BRAND_DEFAULT_PRESET,
        } as any;
      }
      return data as any;
    },
    enabled: !!user,
  });

  const handleDeleteCompany = async () => {
    if (!activeCompany) return;
    if (window.confirm(`Êtes-vous certain de vouloir supprimer l'entreprise "${activeCompany.name}" ? Cette action supprimera tous les documents et jobs associés.`)) {
      try {
        await deleteCompany.mutateAsync(activeCompany.id);
        toast.success("Entreprise supprimée");
        navigate('/entreprises');
      } catch (err: any) {
        toast.error("Erreur: " + err.message);
      }
    }
  };

  useEffect(() => {
    if (preferences) {
      setApiKey(preferences.custom_api_key || '');
    }
  }, [preferences]);

  useEffect(() => {
    if (!profileData) return;
    setProfileForm({
      first_name: profileData.first_name || '',
      last_name: profileData.last_name || '',
      job_title: profileData.job_title || '',
      phone: profileData.phone || '',
      avatar_path: profileData.avatar_path || '',
      avatar_url: profileData.avatar_url || '',
    });
    const lang = profileData.interface_language === 'en_ca' ? 'en_ca' : 'fr_qc';
    const preset = normalizeThemePreset(profileData.theme_preset || 'NOIR');
    const color = profileData.theme_color || BRAND_DEFAULT_COLOR;
    setSelectedLanguage(lang);
    setSelectedTheme(preset);
    setThemeColor(color);
    setTwoFactorEnabled(Boolean((profileData as any).two_factor_enabled));
    void applyLanguage(lang);
  }, [profileData?.id, profileData?.updated_at]);

  const startEnableTwoFactor = async () => {
    if (!user?.email) return;
    setTwoFactorLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: user.email,
      options: { shouldCreateUser: false },
    });
    setTwoFactorLoading(false);
    if (error) {
      toast.error("Impossible d'envoyer le code 2FA.");
      return;
    }
    setShowTwoFactorOtp(true);
    toast.success(`Code envoye a ${user.email}`);
  };

  const confirmEnableTwoFactor = async () => {
    if (!user?.email || twoFactorOtp.length !== 6) return;
    setTwoFactorLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: user.email,
      token: twoFactorOtp,
      type: 'email',
    });
    if (error) {
      setTwoFactorLoading(false);
      toast.error('Code invalide ou expire.');
      return;
    }
    await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        two_factor_enabled: true,
        two_factor_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any);
    setTwoFactorEnabled(true);
    setShowTwoFactorOtp(false);
    setTwoFactorOtp('');
    setTwoFactorLoading(false);
    toast.success('Double authentification activee.');
  };

  const disableTwoFactor = async () => {
    if (!user) return;
    setTwoFactorLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ two_factor_enabled: false, updated_at: new Date().toISOString() } as any)
      .eq('id', user.id);
    setTwoFactorLoading(false);
    if (error) {
      toast.error('Impossible de desactiver la 2FA.');
      return;
    }
    setTwoFactorEnabled(false);
    setShowTwoFactorOtp(false);
    setTwoFactorOtp('');
    toast.success('Double authentification desactivee.');
  };

  const handleLanguageChange = async (lang: InterfaceLanguage) => {
    if (!user) return;
    const previous = selectedLanguage;
    setSelectedLanguage(lang);
    try {
      await saveUserLanguage(user.id, lang);
      const now = new Date().toISOString();
      queryClient.setQueryData(['user-profile', user.id], (prev: Record<string, unknown> | undefined) =>
        prev ? { ...prev, interface_language: lang, updated_at: now } : prev
      );
      await queryClient.invalidateQueries({ queryKey: ['user-profile', user.id] });
      toast.success(lang === 'fr_qc' ? t('settings.lang_updated_fr') : t('settings.lang_updated_en'));
    } catch (error: any) {
      if (isMissingProfileColumnsError(error)) {
        await applyLanguage(lang);
        try {
          localStorage.setItem(`conformirh_lang_${user.id}`, lang);
        } catch {
          /* ignore */
        }
        await persistFallbackUiPrefs({ language: lang });
        toast.success(lang === 'fr_qc' ? t('settings.lang_updated_fr') : t('settings.lang_updated_en'));
        return;
      }
      setSelectedLanguage(previous);
      void applyLanguage(previous);
      toast.error(t('settings.lang_save_error'));
    }
  };

  const applyAndSaveTheme = async (presetName: ThemePresetName, primaryColor: string) => {
    if (!user) return;
    const previousTheme = selectedTheme;
    const previousColor = themeColor;
    setSelectedTheme(presetName);
    setThemeColor(primaryColor);
    try {
      await saveUserTheme(user.id, presetName, primaryColor);
      updatePreferences.mutate({ theme_color: presetName === 'PERSO' ? primaryColor : presetName.toLowerCase() as any });
      toast.success(t('settings.theme_updated'));
    } catch (error: any) {
      setSelectedTheme(previousTheme);
      setThemeColor(previousColor);
      toast.error(t('settings.theme_save_error'));
    }
  };

  const handleThemeChange = async (presetName: ThemePresetName) => {
    if (presetName === 'PERSO') {
      customColorInputRef.current?.click();
      return;
    }
    await applyAndSaveTheme(presetName, THEME_PRESETS[presetName]);
  };

  useEffect(() => {
    let objectUrl: string | null = null;
    const loadAvatarPreview = async () => {
      const url = (profileForm.avatar_url || '').trim();
      if (url.startsWith('http://') || url.startsWith('https://')) {
        setAvatarPreviewUrl(url);
        return;
      }
      if (!profileForm.avatar_path) {
        setAvatarPreviewUrl(null);
        return;
      }
      if (!profileForm.avatar_path.includes('/profile/')) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(profileForm.avatar_path);
        if (data?.publicUrl) {
          setAvatarPreviewUrl(data.publicUrl);
          return;
        }
      }
      const bucket = supabase.storage.from('user-references');
      const signed = await bucket.createSignedUrl(profileForm.avatar_path, 60 * 60 * 24 * 7);
      if (!signed.error && signed.data?.signedUrl) {
        setAvatarPreviewUrl(signed.data.signedUrl);
        return;
      }
      const downloaded = await bucket.download(profileForm.avatar_path);
      if (!downloaded.error && downloaded.data) {
        objectUrl = URL.createObjectURL(downloaded.data);
        setAvatarPreviewUrl(objectUrl);
      } else {
        setAvatarPreviewUrl(null);
      }
    };
    void loadAvatarPreview();
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [profileForm.avatar_url, profileForm.avatar_path]);

  const handleSaveApiKey = async () => {
    setIsSaving(true);
    try {
      await updatePreferences.mutateAsync({ custom_api_key: apiKey });
      toast.success(t('settings.api_key_saved'));
    } catch (err: any) {
      toast.error('Erreur lors de la sauvegarde : ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      const payload = {
        first_name: profileForm.first_name || null,
        last_name: profileForm.last_name || null,
        job_title: profileForm.job_title || null,
        phone: profileForm.phone || null,
        avatar_path: profileForm.avatar_path || null,
        avatar_url: profileForm.avatar_url || null,
        updated_at: new Date().toISOString(),
      };

      const { data: updatedRow, error: updateErr } = await supabase
        .from('profiles')
        .update(payload as any)
        .eq('id', user.id)
        .select('id')
        .maybeSingle();

      if (updateErr) throw updateErr;

      if (!updatedRow) {
        const fullName =
          `${profileForm.first_name || ''} ${profileForm.last_name || ''}`.trim() || '';
        const { error: insertErr } = await supabase.from('profiles').insert({
          id: user.id,
          email: user.email ?? '',
          full_name: fullName,
          ...payload,
        } as any);
        if (insertErr) throw insertErr;
      }

      await queryClient.invalidateQueries({ queryKey: ['user-profile', user.id] });
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      toast.success(t('settings.profile_updated'));
    } catch (err: unknown) {
      toast.error(formatSupabaseWriteError(err) || 'Erreur lors de la mise à jour du profil');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) {
      e.target.value = '';
      return;
    }

    const contentType = normalizeAvatarContentType(file);
    if (!contentType || !AVATAR_ALLOWED_MIMES.includes(contentType as (typeof AVATAR_ALLOWED_MIMES)[number])) {
      toast.error('Format non supporté. Utilisez JPG, PNG, WebP ou GIF.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image trop lourde. Maximum 5 Mo.');
      e.target.value = '';
      return;
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${user.id}/avatar.${fileExt}`;

    setUploadingAvatar(true);
    try {
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file, {
        contentType,
        upsert: true,
        cacheControl: '3600',
      });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

      const avatarPayload = {
        avatar_url: publicUrl,
        avatar_path: filePath,
        updated_at: new Date().toISOString(),
      };

      const { data: updatedRow, error: profileUpdateErr } = await supabase
        .from('profiles')
        .update(avatarPayload as any)
        .eq('id', user.id)
        .select('id')
        .maybeSingle();

      if (profileUpdateErr) throw profileUpdateErr;

      if (!updatedRow) {
        const fullName =
          `${profileForm.first_name || ''} ${profileForm.last_name || ''}`.trim() || '';
        const { error: insertErr } = await supabase.from('profiles').insert({
          id: user.id,
          email: user.email ?? '',
          full_name: fullName,
          ...avatarPayload,
        } as any);
        if (insertErr) throw insertErr;
      }

      setProfileForm((prev) => ({ ...prev, avatar_url: publicUrl, avatar_path: filePath }));
      setAvatarPreviewUrl(publicUrl);
      await queryClient.invalidateQueries({ queryKey: ['user-profile', user.id] });
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      toast.success(t('settings.photo_updated'));
    } catch (err: unknown) {
      toast.error(formatSupabaseWriteError(err) || 'Erreur lors du téléversement de la photo');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const hasApiKey = Boolean(preferences?.custom_api_key);
  const genCount = preferences?.generation_count || 0;
  const genLimit = 15;
  const limitsReached = genCount >= genLimit;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Icon name="settings" className="h-6 w-6 text-primary"/> {t('settings.title')}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">{t('settings.subtitle')}</p>
      </div>

      {companies.length > 0 && (
        <Card className="border shadow-sm">
          <CardContent className="pt-5 space-y-3">
            <Label className="text-sm font-semibold">{t('settings.active_company')}</Label>
            <div className="flex items-center gap-3">
              <CompanySelector variant="settings" />
            </div>
            <p className="text-xs text-muted-foreground">{t('settings.prefs_company_note')}</p>
            <p className="text-xs text-muted-foreground">{t('settings.prefs_company_scopes')}</p>
            {activeCompany ? (
              <div className="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm space-y-1.5">
                <p className="font-semibold text-foreground">{activeCompany.name}</p>
                <p className="text-xs text-muted-foreground">
                  {[activeCompany.sector, activeCompany.province].filter(Boolean).join(' · ')}
                  {activeCompany.company_size ? ` · ${activeCompany.company_size}` : ''}
                </p>
                <Link
                  to="/entreprise"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  {t('settings.edit_company_profile')}
                  <Icon name="arrow_right" className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 h-12 bg-slate-100/50 p-1 rounded-xl">
          <TabsTrigger value="general" className="group text-sm data-[state=active]:bg-primary data-[state=active]:text-white h-10 rounded-lg transition-all font-black">
            <Icon name="settings" className="w-4 h-4 mr-2 text-primary group-data-[state=active]:text-white"/> {t('settings.general')}
          </TabsTrigger>
          <TabsTrigger value="ai" className="group text-sm data-[state=active]:bg-primary data-[state=active]:text-white h-10 rounded-lg transition-all font-black">
            <Icon name="sparkles" className="w-4 h-4 mr-2 text-primary group-data-[state=active]:text-white"/> {t('settings.ai_personalization')}
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="general" className="space-y-6">
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="account_circle" className="h-5 w-5 text-primary"/> {t('settings.profile_section')}
              </CardTitle>
              <CardDescription>{t('settings.profile_subtitle')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-full border border-primary/20 bg-primary/10 overflow-hidden flex items-center justify-center shadow-sm">
                  {avatarPreviewUrl ? (
                    <img src={avatarPreviewUrl} alt={t('documents.profile_photo_alt')} className="h-full w-full object-cover" />
                  ) : (
                    <Icon name="person" className="h-9 w-9 text-primary" />
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    id="settings-avatar-upload"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={uploadingAvatar}
                  />
                  <label
                    htmlFor="settings-avatar-upload"
                    className={cn(
                      'inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm cursor-pointer hover:bg-accent/50',
                      uploadingAvatar && 'pointer-events-none opacity-60'
                    )}
                  >
                    {uploadingAvatar ? t('forgot_password.uploading') : t('documents.choose_photo')}
                  </label>
                  <p className="text-xs text-muted-foreground">{t('documents.photo_hint')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>{t('auth.first_name')}</Label>
                  <Input
                    value={profileForm.first_name}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, first_name: e.target.value }))}
                    className="h-10 mt-1"
                  />
                </div>
                <div>
                  <Label>{t('auth.last_name')}</Label>
                  <Input
                    value={profileForm.last_name}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, last_name: e.target.value }))}
                    className="h-10 mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>{t('settings.position')}</Label>
                  <Input
                    value={profileForm.job_title}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, job_title: e.target.value }))}
                    className="h-10 mt-1"
                  />
                </div>
                <div>
                  <Label>{t('settings.phone')}</Label>
                  <Input
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="h-10 mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveProfile} disabled={savingProfile || uploadingAvatar}>
                  {savingProfile ? t('settings.saving_profile') : t('settings.save_profile')}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Account */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="mail" className="h-5 w-5 text-primary"/> {t('settings.account_section')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>{t('settings.email')}</Label>
                <Input value={user?.email || ''} disabled className="h-10 mt-1 bg-muted" />
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="shield_lock" className="h-5 w-5 text-primary"/> {t('settings.two_fa_section')}
              </CardTitle>
              <CardDescription>{t('settings.two_fa_subtitle')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm">{t('settings.two_fa_status')}: <span className={cn("font-semibold", twoFactorEnabled ? "text-emerald-600" : "text-slate-500")}>{twoFactorEnabled ? t('settings.two_fa_enabled') : t('settings.two_fa_disabled')}</span></p>
                {!twoFactorEnabled ? (
                  <Button onClick={startEnableTwoFactor} disabled={twoFactorLoading}>
                    {twoFactorLoading ? t('settings.sending') : t('settings.enable_2fa')}
                  </Button>
                ) : (
                  <Button variant="outline" onClick={disableTwoFactor} disabled={twoFactorLoading}>
                    {t('settings.two_fa_disable_short')}
                  </Button>
                )}
              </div>

              {showTwoFactorOtp && !twoFactorEnabled && (
                <div className="space-y-2 border rounded-lg p-3 bg-slate-50">
                  <Label>{t('settings.two_fa_otp_label')}</Label>
                  <Input
                    value={twoFactorOtp}
                    maxLength={6}
                    inputMode="numeric"
                    onChange={(e) => setTwoFactorOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                  />
                  <Button onClick={confirmEnableTwoFactor} disabled={twoFactorLoading || twoFactorOtp.length !== 6}>
                    {t('settings.two_fa_confirm')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* API Key */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="key" className="h-5 w-5 text-primary"/> Clé API Claude (Anthropic)
              </CardTitle>
              <CardDescription>
                ConformiRH nécessite l'intelligence de Claude 3.5 Sonnet pour générer les documents légaux avec précision.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              
              {!hasApiKey && (
                <div className={`p-4 rounded-lg flex items-start gap-3 border ${limitsReached ? 'bg-red-50 border-red-200 text-red-800' : 'bg-blue-50/50 border-blue-200'}`}>
                  <Icon name="alert_circle" className={`h-5 w-5 mt-0.5 shrink-0 ${limitsReached ? 'text-red-600' : 'text-blue-600'}`}/>
                  <div>
                    <h4 className="font-medium text-sm">Clé API par défaut (Mode Découverte)</h4>
                    <p className="text-xs mt-1 text-muted-foreground">
                      Vous utilisez actuellement la clé de test fournie avec la plateforme. Ce mode est limité à {genLimit} documents par profil.
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-full bg-muted rounded-full h-2.5">
                        <div 
                          className={`h-2.5 rounded-full ${limitsReached ? 'bg-red-500' : 'bg-blue-500'}`} 
                          style={{ width: `${Math.min((genCount / genLimit) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-medium whitespace-nowrap">{genCount} / {genLimit}</span>
                    </div>
                  </div>
                </div>
              )}

              {hasApiKey && (
                <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg flex items-center gap-3 text-sm">
                  <Icon name="check_circle2" className="h-5 w-5 text-green-600 shrink-0"/>
                  <div>Vous utilisez votre propre clé API. Les générations sont illimitées !</div>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t">
                <Label>Votre clé API secrète (sk-ant-...)</Label>
                <div className="flex gap-2 text-red">
                  <Input 
                    placeholder="sk-ant-..." 
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="flex-1 font-mono text-sm"
                  />
                  <Button onClick={handleSaveApiKey} disabled={isSaving}>
                    {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Obtenez votre propre clé API sur <a href="https://console.anthropic.com" target="_blank" rel="noopener" className="text-secondary underline hover:text-secondary/80">console.anthropic.com</a>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className="border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="bell" className="h-5 w-5 text-primary"/> {t('settings.notifications_title')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{t('settings.notifications_body')}</p>
            </CardContent>
          </Card>

          {/* Langue de l'interface */}
          <Card className="border shadow-sm overflow-hidden">
            <CardHeader className="pb-3 bg-slate-50/50">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="language" className="h-5 w-5 text-primary"/> {t('settings.language_section')}
              </CardTitle>
              <CardDescription>{t('settings.language_subtitle')}</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => void handleLanguageChange('fr_qc')}
                    className={cn(
                      "p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3",
                      selectedLanguage === 'fr_qc' 
                        ? "border-[2px] border-[var(--color-primary)] bg-blue-50/50" 
                        : "border border-[#E5E7EB] bg-white hover:border-blue-100"
                    )}
                  >
                    <div className={cn(
                      "h-4 w-4 rounded-full border-2 flex items-center justify-center",
                      selectedLanguage === 'fr_qc' ? "border-blue-600" : "border-slate-300"
                    )}>
                      {selectedLanguage === 'fr_qc' && <div className="h-2 w-2 rounded-full bg-blue-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t('settings.french_qc')}</p>
                      <p className="text-[10px] text-slate-500">{t('settings.french_default')}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleLanguageChange('en_ca')}
                    className={cn(
                      "p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3",
                      selectedLanguage === 'en_ca' 
                        ? "border-[2px] border-[var(--color-primary)] bg-blue-50/50" 
                        : "border border-[#E5E7EB] bg-white hover:border-blue-100"
                    )}
                  >
                    <div className={cn(
                      "h-4 w-4 rounded-full border-2 flex items-center justify-center",
                      selectedLanguage === 'en_ca' ? "border-blue-600" : "border-slate-300"
                    )}>
                      {selectedLanguage === 'en_ca' && <div className="h-2 w-2 rounded-full bg-blue-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t('settings.english_ca')}</p>
                      <p className="text-[10px] text-slate-500">{t('settings.english_beta')}</p>
                    </div>
                  </button>
                </div>
                
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                  <Icon name="info" className="h-4 w-4 text-blue-500 mt-0.5 shrink-0"/>
                  <p className="text-[11px] text-slate-600 leading-normal italic">{t('settings.language_note')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Thème & Apparence */}
          <Card className="border shadow-sm overflow-hidden">
            <CardHeader className="pb-3 bg-slate-50/50">
              <CardTitle className="text-lg flex items-center gap-2">
                <Icon name="palette" className="h-5 w-5 text-primary"/> {t('settings.theme_section')}
              </CardTitle>
              <CardDescription>{t('settings.theme_subtitle')}</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  { id: 'BLEU' as ThemePresetName, color: 'bg-blue-600' },
                  { id: 'ROSE' as ThemePresetName, color: 'bg-rose-500' },
                  { id: 'VIOLET' as ThemePresetName, color: 'bg-violet-600' },
                  { id: 'VERT' as ThemePresetName, color: 'bg-emerald-600' },
                  { id: 'ORANGE' as ThemePresetName, color: 'bg-orange-500' },
                  { id: 'NOIR' as ThemePresetName, color: 'bg-slate-900' },
                  { id: 'GRIS' as ThemePresetName, color: 'bg-slate-500' },
                ].map((row) => (
                  <button
                    type="button"
                    key={row.id}
                    onClick={() => handleThemeChange(row.id)}
                    className={cn(
                      "p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 relative hover:scale-105",
                      selectedTheme === row.id
                        ? "border-[2px] border-primary bg-primary/5 ring-2 ring-primary/10" 
                        : "border-slate-100 bg-white hover:border-slate-200"
                    )}
                  >
                    <div className={cn("h-8 w-8 rounded-full shadow-lg", row.color)} />
                    <span className="text-[11px] font-bold uppercase tracking-wider">
                      {t(`settings.theme_preset_${String(row.id).toLowerCase()}`)}
                    </span>
                    {selectedTheme === row.id && (
                       <div className="absolute top-1 right-1 h-4 w-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                         <Icon name="check" className="h-3 w-3" />
                       </div>
                    )}
                  </button>
                ))}

                {/* Option Couleur Personnalisée */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('PERSO')}
                  className={cn(
                    "p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 relative hover:scale-105",
                    selectedTheme === 'PERSO'
                      ? "border-[2px] border-primary bg-primary/5 ring-2 ring-primary/10"
                      : "border-slate-100 bg-white hover:border-slate-200"
                  )}
                >
                  <div className="relative h-8 w-8 rounded-full shadow-lg overflow-hidden border border-slate-200" style={{ backgroundColor: themeColor }}>
                    <input
                      ref={customColorInputRef}
                      type="color"
                      value={themeColor}
                      onInput={(e) => {
                        const c = (e.target as HTMLInputElement).value;
                        setThemeColor(c);
                        applyThemeColor(c, 'PERSO');
                      }}
                      onChange={async (e) => {
                        const c = e.target.value;
                        await applyAndSaveTheme('PERSO', c);
                      }}
                      className="absolute inset-x-[-50%] inset-y-[-50%] w-[200%] h-[200%] cursor-pointer opacity-0"
                    />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider">{t('settings.theme_preset_perso')}</span>
                  {selectedTheme === 'PERSO' && (
                     <div className="absolute top-1 right-1 h-4 w-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                       <Icon name="check" className="h-3 w-3" />
                     </div>
                  )}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border shadow-sm overflow-hidden bg-white">
            <CardHeader className="pb-3 bg-white">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-900">
                <Icon name="warning" className="h-5 w-5 text-primary"/> Zone de danger
              </CardTitle>
              <CardDescription className="text-slate-600">
                Ces actions sont irréversibles. Soyez prudent.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Supprimer l'entreprise</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Supprime toutes les données associées : jobs, documents, dossiers.</p>
                </div>
                <Button 
                    variant="destructive" 
                    onClick={handleDeleteCompany}
                    className="gap-2 font-black rounded-xl h-10 px-6 shadow-lg shadow-red-200"
                >
                    <Icon name="delete_forever" className="h-5 w-5" /> SUPPRIMER
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="ai" className="mt-0 pt-0 space-y-6">
          <AIPersonalizationSettings companyId={activeCompanyId} hideCompanySwitcher />
        </TabsContent>
        
      </Tabs>
    </div>
  );
}
