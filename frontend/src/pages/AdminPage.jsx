import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Settings, Lock, Save, ArrowLeft, MapPin, DollarSign, TreePine, RefreshCw, Mail, Key, FileText } from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [settings, setSettings] = useState({
    base_address: "",
    rate_per_km: 0.75,
    ingeo_min_per_tap: 0.15,
    ingeo_max_per_tap: 0.27,
    client_min_per_tap: 0.13,
    client_max_per_tap: 0.23,
    notification_email: "info@sercovier.ca",
    sender_email: "onboarding@resend.dev",
    resend_api_key: "",
    openrouteservice_api_key: "",
    disclaimer_text: ""
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    
    try {
      await axios.post(`${API}/admin/login`, { password });
      setIsAuthenticated(true);
      toast.success("Connexion réussie");
      fetchSettings();
    } catch (error) {
      toast.error("Mot de passe incorrect");
    } finally {
      setLoginLoading(false);
    }
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
    } catch (error) {
      toast.error("Erreur lors du chargement des paramètres");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const response = await axios.put(`${API}/settings`, settings);
      setSettings(response.data);
      toast.success("Paramètres sauvegardés avec succès");
    } catch (error) {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === "number" ? parseFloat(value) || 0 : value
    }));
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSettings();
    }
  }, [isAuthenticated]);

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <Card className="w-full max-w-md card-maple" data-testid="login-card">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-maple rounded-full flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-honey" />
            </div>
            <CardTitle className="font-heading text-3xl text-maple">
              Administration
            </CardTitle>
            <CardDescription className="font-body text-charcoal/70">
              Entrez le mot de passe pour accéder aux paramètres
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="password" className="font-body font-bold text-maple">
                  Mot de passe
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-maple"
                  data-testid="admin-password-input"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loginLoading}
                className="btn-primary w-full"
                data-testid="admin-login-btn"
              >
                {loginLoading ? (
                  <div className="spinner mx-auto"></div>
                ) : (
                  "Se connecter"
                )}
              </Button>
              <a 
                href="/" 
                className="block text-center font-body text-maple hover:text-honey transition-colors"
                data-testid="back-to-home"
              >
                <ArrowLeft className="w-4 h-4 inline mr-2" />
                Retour au calculateur
              </a>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin Panel
  return (
    <div className="min-h-screen bg-cream">
      {/* Header */}
      <header className="bg-maple text-cream py-4 px-6 shadow-lg">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Settings className="w-8 h-8 text-honey" />
            <h1 className="font-heading text-2xl md:text-3xl tracking-wider">
              Configuration
            </h1>
          </div>
          <a 
            href="/" 
            className="flex items-center gap-2 text-honey hover:text-cream transition-colors"
            data-testid="back-to-calculator"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden md:inline font-body text-sm">Retour</span>
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="spinner w-12 h-12"></div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-8">
            {/* API Keys */}
            <Card className="card-maple" data-testid="settings-api-keys-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <Key className="w-6 h-6 text-honey" />
                  Clés API
                </CardTitle>
                <CardDescription className="font-body">
                  Configuration des clés API pour les services externes (laisser vide pour utiliser les valeurs par défaut)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resend_api_key" className="font-body font-bold text-maple">
                    Clé API Resend (pour l'envoi de courriels)
                  </Label>
                  <Input
                    id="resend_api_key"
                    name="resend_api_key"
                    type="password"
                    value={settings.resend_api_key || ""}
                    onChange={handleInputChange}
                    placeholder="re_xxxxxxxxx..."
                    className="input-maple"
                    data-testid="input-resend-api-key"
                  />
                  <p className="text-xs text-charcoal/60">Obtenez votre clé sur resend.com</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="openrouteservice_api_key" className="font-body font-bold text-maple">
                    Clé API OpenRouteService (pour le calcul de distance)
                  </Label>
                  <Input
                    id="openrouteservice_api_key"
                    name="openrouteservice_api_key"
                    type="password"
                    value={settings.openrouteservice_api_key || ""}
                    onChange={handleInputChange}
                    placeholder="eyJvcmciOi..."
                    className="input-maple"
                    data-testid="input-ors-api-key"
                  />
                  <p className="text-xs text-charcoal/60">Obtenez votre clé sur openrouteservice.org</p>
                </div>
              </CardContent>
            </Card>

            {/* Email Configuration */}
            <Card className="card-maple" data-testid="settings-email-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <Mail className="w-6 h-6 text-honey" />
                  Configuration des Courriels
                </CardTitle>
                <CardDescription className="font-body">
                  Configuration des adresses courriel pour l'envoi des estimations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="notification_email" className="font-body font-bold text-maple">
                    Courriel de destination (où recevoir les PDF)
                  </Label>
                  <Input
                    id="notification_email"
                    name="notification_email"
                    type="email"
                    value={settings.notification_email}
                    onChange={handleInputChange}
                    placeholder="info@sercovier.ca"
                    className="input-maple"
                    data-testid="input-notification-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sender_email" className="font-body font-bold text-maple">
                    Courriel d'expéditeur (doit être vérifié dans Resend)
                  </Label>
                  <Input
                    id="sender_email"
                    name="sender_email"
                    type="email"
                    value={settings.sender_email || ""}
                    onChange={handleInputChange}
                    placeholder="noreply@votredomaine.ca"
                    className="input-maple"
                    data-testid="input-sender-email"
                  />
                  <p className="text-xs text-charcoal/60">Vérifiez votre domaine sur resend.com/domains pour utiliser votre propre adresse</p>
                </div>
              </CardContent>
            </Card>

            {/* Disclaimer Text */}
            <Card className="card-maple" data-testid="settings-disclaimer-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <FileText className="w-6 h-6 text-honey" />
                  Texte d'Avertissement
                </CardTitle>
                <CardDescription className="font-body">
                  Le texte affiché sous les résultats d'estimation (note de bas de page)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="disclaimer_text" className="font-body font-bold text-maple">
                    Texte à afficher
                  </Label>
                  <Textarea
                    id="disclaimer_text"
                    name="disclaimer_text"
                    value={settings.disclaimer_text || ""}
                    onChange={handleInputChange}
                    placeholder="Cette évaluation est approximative..."
                    className="input-maple min-h-[120px]"
                    data-testid="input-disclaimer-text"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Base Address */}
            <Card className="card-maple" data-testid="settings-address-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-honey" />
                  Adresse de Base
                </CardTitle>
                <CardDescription className="font-body">
                  L'adresse de départ pour le calcul des distances (bureau d'innGéo)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="base_address" className="font-body font-bold text-maple">
                    Adresse complète
                  </Label>
                  <Input
                    id="base_address"
                    name="base_address"
                    value={settings.base_address}
                    onChange={handleInputChange}
                    placeholder="123 Rue Principale, Ville, QC"
                    className="input-maple"
                    data-testid="input-base-address"
                  />
                  {settings.base_lat && settings.base_lon && (
                    <p className="text-sm text-charcoal/60 font-body">
                      Coordonnées: {settings.base_lat.toFixed(4)}, {settings.base_lon.toFixed(4)}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Rate per KM */}
            <Card className="card-maple" data-testid="settings-rate-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <DollarSign className="w-6 h-6 text-honey" />
                  Taux Kilométrique
                </CardTitle>
                <CardDescription className="font-body">
                  Le coût par kilomètre pour les déplacements (aller-retour)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="rate_per_km" className="font-body font-bold text-maple">
                    Taux par km ($)
                  </Label>
                  <Input
                    id="rate_per_km"
                    name="rate_per_km"
                    type="number"
                    step="0.01"
                    min="0"
                    value={settings.rate_per_km}
                    onChange={handleInputChange}
                    className="input-maple w-40"
                    data-testid="input-rate-per-km"
                  />
                </div>
              </CardContent>
            </Card>

            {/* innGéo Rates */}
            <Card className="card-maple" data-testid="settings-ingeo-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <TreePine className="w-6 h-6 text-honey" />
                  Option 1: Relevés par innGéo
                </CardTitle>
                <CardDescription className="font-body">
                  Fourchette de prix par entaille lorsque innGéo effectue les relevés
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="ingeo_min_per_tap" className="font-body font-bold text-maple">
                      Minimum par entaille ($)
                    </Label>
                    <Input
                      id="ingeo_min_per_tap"
                      name="ingeo_min_per_tap"
                      type="number"
                      step="0.01"
                      min="0"
                      value={settings.ingeo_min_per_tap}
                      onChange={handleInputChange}
                      className="input-maple"
                      data-testid="input-ingeo-min"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ingeo_max_per_tap" className="font-body font-bold text-maple">
                      Maximum par entaille ($)
                    </Label>
                    <Input
                      id="ingeo_max_per_tap"
                      name="ingeo_max_per_tap"
                      type="number"
                      step="0.01"
                      min="0"
                      value={settings.ingeo_max_per_tap}
                      onChange={handleInputChange}
                      className="input-maple"
                      data-testid="input-ingeo-max"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Client Rates */}
            <Card className="card-maple" data-testid="settings-client-card">
              <CardHeader>
                <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                  <TreePine className="w-6 h-6 text-honey" />
                  Option 2: Relevés par le Client
                </CardTitle>
                <CardDescription className="font-body">
                  Fourchette de prix par entaille lorsque le client effectue les relevés
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="client_min_per_tap" className="font-body font-bold text-maple">
                      Minimum par entaille ($)
                    </Label>
                    <Input
                      id="client_min_per_tap"
                      name="client_min_per_tap"
                      type="number"
                      step="0.01"
                      min="0"
                      value={settings.client_min_per_tap}
                      onChange={handleInputChange}
                      className="input-maple"
                      data-testid="input-client-min"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client_max_per_tap" className="font-body font-bold text-maple">
                      Maximum par entaille ($)
                    </Label>
                    <Input
                      id="client_max_per_tap"
                      name="client_max_per_tap"
                      type="number"
                      step="0.01"
                      min="0"
                      value={settings.client_max_per_tap}
                      onChange={handleInputChange}
                      className="input-maple"
                      data-testid="input-client-max"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex gap-4 justify-end">
              <Button
                type="button"
                onClick={fetchSettings}
                className="btn-secondary flex items-center gap-2"
                data-testid="refresh-settings-btn"
              >
                <RefreshCw className="w-5 h-5" />
                Actualiser
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
                data-testid="save-settings-btn"
              >
                {saving ? (
                  <div className="spinner"></div>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Sauvegarder
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-maple text-cream py-6 mt-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="font-body text-sm opacity-80">
            Panneau d'administration - innGéo
          </p>
        </div>
      </footer>
    </div>
  );
}
