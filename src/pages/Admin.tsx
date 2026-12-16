import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Lock, Shield, FileText, History, AlertTriangle, ArrowLeft, Loader2, Layers, Trash2, GraduationCap, Bot, Palette, CircleDot, LogIn, Download, LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ReportCard } from '@/components/moderation/ReportCard';
import { AuditLogTable } from '@/components/moderation/AuditLogTable';
import { EventsOverviewPanel } from '@/components/admin/EventsOverviewPanel';
import { WeeklyQuestionPanel } from '@/components/admin/WeeklyQuestionPanel';
import { ContactSubmissionsPanel } from '@/components/admin/ContactSubmissionsPanel';
import { ThemePanel } from '@/components/admin/ThemePanel';
import { AuthDialog } from '@/components/AuthDialog';
import { useReports } from '@/hooks/useReports';
import { useGrantAdminRole, useIsAdmin } from '@/hooks/useAdminRole';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';


export default function Admin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: isAdminLoading } = useIsAdmin();
  const [password, setPassword] = useState('');
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const grantAdminRole = useGrantAdminRole();
  const queryClient = useQueryClient();

  // Determine unlock state: use persisted admin role
  const isUnlocked = !!isAdmin;

  const { data: reports = [], isLoading: reportsLoading } = useReports(isUnlocked);

  const handleUnlock = async () => {
    try {
      await grantAdminRole.mutateAsync(password);
      setPassword('');
      toast.success(t('admin.toast.adminUnlocked'));
    } catch (err: any) {
      toast.error(err.message || t('admin.toast.wrongPassword'));
      setPassword('');
    }
  };


  const pendingReports = reports.filter((r) => r.status === 'Unreviewed' || r.status === 'In-Review');
  const reviewedReports = reports.filter((r) => r.status === 'No-Suspicion' || r.status === 'Suspicion');

  if (authLoading || isAdminLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <h1 className="text-lg font-semibold text-foreground">Admin Dashboard</h1>
            </div>
          </div>
          {isUnlocked && (
            <Badge variant="outline" className="text-green-600 border-green-600">
              <Lock className="w-3 h-3 mr-1" />
              Freigeschaltet
            </Badge>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {!user ? (
            /* State 1: Not signed in */
            <motion.div
              key="signed-out"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-card border border-border rounded-lg p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <LogIn className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-lg font-semibold text-foreground">Anmeldung erforderlich</h2>
                <p className="text-sm text-muted-foreground">
                  Bitte melde dich an, um auf das Admin-Dashboard zuzugreifen.
                </p>
                <Button onClick={() => setAuthDialogOpen(true)} className="w-full">
                  <LogIn className="w-4 h-4 mr-2" />
                  Einloggen
                </Button>
              </div>
              <AuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} loginOnly />
            </motion.div>
          ) : !isUnlocked ? (
            /* State 2: Signed in, needs password */
            <motion.div
              key="locked"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Lock className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Zugang erforderlich</h2>
                    <p className="text-sm text-muted-foreground">
                      Geben Sie das Admin-Passwort ein
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Input
                    type="password"
                    placeholder="Passwort eingeben..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                    className="bg-background"
                  />
                  <Button 
                    onClick={handleUnlock} 
                    className="w-full"
                    disabled={grantAdminRole.isPending}
                  >
                    {grantAdminRole.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Shield className="w-4 h-4 mr-2" />
                    )}
                    Freischalten
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : (
            /* State 3: Admin unlocked */
            <motion.div
              key="unlocked"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Tabs defaultValue="events" className="w-full">
                <TabsList className="flex flex-wrap h-auto gap-1 w-full max-w-4xl mb-6">
                  <TabsTrigger value="events" className="flex-shrink-0">
                    <LayoutGrid className="w-4 h-4 mr-1" />
                    {t('admin.events.tab')}
                  </TabsTrigger>
                  <TabsTrigger value="weekly" className="flex-shrink-0">
                    <CircleDot className="w-4 h-4 mr-1" />
                    {t('admin.weekly.tab')}
                  </TabsTrigger>
                  <TabsTrigger value="appearance" className="flex-shrink-0">
                    <Palette className="w-4 h-4 mr-1" />
                    {t('admin.theme.defaultTab')}
                  </TabsTrigger>
                  <TabsTrigger value="reporting" className="relative flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 mr-1" />
                    Reporting
                    {pendingReports.length > 0 && (
                      <Badge 
                        variant="destructive" 
                        className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
                      >
                        {pendingReports.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="contact">{t('start.contact.adminTitle')}</TabsTrigger>
                </TabsList>

                <TabsContent value="events">
                  <EventsOverviewPanel />
                </TabsContent>

                <TabsContent value="weekly">
                  <WeeklyQuestionPanel />
                </TabsContent>
                <TabsContent value="appearance"><ThemePanel /></TabsContent>
                <TabsContent value="contact"><ContactSubmissionsPanel /></TabsContent>






                <TabsContent value="reporting">
                  <Tabs defaultValue="pending" className="w-full">
                    <TabsList className="mb-4">
                      <TabsTrigger value="pending" className="relative">
                        <AlertTriangle className="w-4 h-4 mr-1" />
                        Offen
                        {pendingReports.length > 0 && (
                          <Badge variant="destructive" className="ml-1 h-5 min-w-5 px-1 text-xs">
                            {pendingReports.length}
                          </Badge>
                        )}
                      </TabsTrigger>
                      <TabsTrigger value="reviewed">
                        <FileText className="w-4 h-4 mr-1" />
                        Geprüft
                      </TabsTrigger>
                      <TabsTrigger value="audit">
                        <History className="w-4 h-4 mr-1" />
                        Audit
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="pending">
                      {reportsLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : pendingReports.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                          <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-20" />
                          <p>Keine offenen Meldungen</p>
                        </div>
                      ) : (
                        <div className="grid gap-4 max-w-2xl">
                          {pendingReports.map((report) => (
                            <ReportCard key={report.id} report={report} />
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="reviewed">
                      {reviewedReports.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                          <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                          <p>Keine geprüften Meldungen</p>
                        </div>
                      ) : (
                        <div className="grid gap-4 max-w-2xl">
                          {reviewedReports.map((report) => (
                            <ReportCard key={report.id} report={report} />
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="audit">
                      <div className="bg-card border border-border rounded-lg p-4">
                        <AuditLogTable enabled={isUnlocked} />
                      </div>
                    </TabsContent>
                  </Tabs>
                </TabsContent>

              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
