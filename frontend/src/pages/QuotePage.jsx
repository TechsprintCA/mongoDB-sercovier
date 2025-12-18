import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { MapPin, Phone, Mail, TreePine, Calculator, Send, Settings, CheckCircle } from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function QuotePage() {
  const [formData, setFormData] = useState({
    client_name: "",
    maple_grove_name: "",
    phone: "",
    email: "",
    maple_grove_address: "",
    num_taps: ""
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [settings, setSettings] = useState(null);

  // Fetch settings on load
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axios.get(`${API}/settings`);
        setSettings(response.data);
      } catch (error) {
        console.error("Error fetching settings:", error);
      }
    };
    fetchSettings();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.client_name || !formData.maple_grove_name || !formData.email || !formData.maple_grove_address || !formData.num_taps) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (parseInt(formData.num_taps) <= 0) {
      toast.error("Le nombre d'entailles doit être supérieur à 0");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(`${API}/quote`, {
        ...formData,
        num_taps: parseInt(formData.num_taps)
      });
      
      setResult(response.data);
      toast.success("Évaluation calculée avec succès!");
      
      if (response.data.pdf_sent) {
        toast.success("Le PDF a été envoyé par courriel", {
          description: "Un courriel de confirmation a été envoyé à info@sercovier.ca"
        });
      }
    } catch (error) {
      console.error("Quote error:", error);
      const errorMessage = error.response?.data?.detail || "Erreur lors du calcul";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      client_name: "",
      maple_grove_name: "",
      phone: "",
      email: "",
      maple_grove_address: "",
      num_taps: ""
    });
    setResult(null);
  };

  return (
    <div className="min-h-screen hero-bg">
      {/* Header */}
      <header className="bg-maple text-cream py-4 px-6 shadow-lg">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_a4409994-4d52-461a-a69f-c0a0fac9b743/artifacts/use9xfmg_LOGO_Sercovier-innGeo.png" 
              alt="Sercovier-innGéo" 
              className="h-10 w-auto"
            />
            <h1 className="font-heading text-xl md:text-2xl tracking-wider">
              L'innovation géomatique au service des érablières
            </h1>
          </div>
          <a 
            href="/admin" 
            className="flex items-center gap-2 text-honey hover:text-cream transition-colors"
            data-testid="admin-link"
          >
            <Settings className="w-5 h-5" />
            <span className="hidden md:inline font-body text-sm">Admin</span>
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        {/* Introduction */}
        <div className="text-center mb-10 animate-slide-in">
          <h2 className="font-heading text-4xl md:text-5xl text-maple mb-4">
            Soumission automatique
          </h2>
          <p className="font-body text-charcoal/80 text-lg max-w-2xl mx-auto">
            Pour obtenir une estimation des coûts du service géomatique afin de cartographier votre érablière, veuillez remplir le formulaire ci-dessous. Vous recevrez les résultats immédiatement.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Form Card */}
          <Card className="card-maple animate-slide-in animate-delay-100" data-testid="quote-form-card">
            <CardHeader>
              <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                <img 
                  src="https://customer-assets.emergentagent.com/job_a4409994-4d52-461a-a69f-c0a0fac9b743/artifacts/use9xfmg_LOGO_Sercovier-innGeo.png" 
                  alt="Sercovier-innGéo" 
                  className="h-8 w-auto"
                />
                Informations de l'Érablière
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="client_name" className="font-body font-bold text-maple">
                    Votre Nom *
                  </Label>
                  <Input
                    id="client_name"
                    name="client_name"
                    value={formData.client_name}
                    onChange={handleInputChange}
                    placeholder="Jean Tremblay"
                    className="input-maple"
                    data-testid="input-client-name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maple_grove_name" className="font-body font-bold text-maple flex items-center gap-2">
                    <TreePine className="w-4 h-4 text-honey" />
                    Nom de l'Érablière *
                  </Label>
                  <Input
                    id="maple_grove_name"
                    name="maple_grove_name"
                    value={formData.maple_grove_name}
                    onChange={handleInputChange}
                    placeholder="Érablière du Rang"
                    className="input-maple"
                    data-testid="input-maple-grove-name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="font-body font-bold text-maple flex items-center gap-2">
                    <Phone className="w-4 h-4 text-honey" />
                    Téléphone
                  </Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="(418) 555-1234"
                    className="input-maple"
                    data-testid="input-phone"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="font-body font-bold text-maple flex items-center gap-2">
                    <Mail className="w-4 h-4 text-honey" />
                    Courriel *
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="jean@exemple.com"
                    className="input-maple"
                    data-testid="input-email"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maple_grove_address" className="font-body font-bold text-maple flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-honey" />
                    Adresse de l'Érablière *
                  </Label>
                  <Input
                    id="maple_grove_address"
                    name="maple_grove_address"
                    value={formData.maple_grove_address}
                    onChange={handleInputChange}
                    placeholder="123 Chemin de l'Érable, Saint-Prosper, QC"
                    className="input-maple"
                    data-testid="input-address"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="num_taps" className="font-body font-bold text-maple">
                    Nombre d'Entailles *
                  </Label>
                  <Input
                    id="num_taps"
                    name="num_taps"
                    type="number"
                    min="1"
                    value={formData.num_taps}
                    onChange={handleInputChange}
                    placeholder="5000"
                    className="input-maple"
                    data-testid="input-num-taps"
                    required
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                    data-testid="submit-quote-btn"
                  >
                    {loading ? (
                      <>
                        <div className="spinner"></div>
                        Calcul en cours...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Calculer
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    onClick={resetForm}
                    className="btn-secondary"
                    data-testid="reset-form-btn"
                  >
                    Effacer
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Results Card */}
          <div className="space-y-6">
            {result ? (
              <Card className="results-card animate-slide-in" data-testid="results-card">
                <CardHeader className="border-b-2 border-maple/20">
                  <CardTitle className="font-heading text-2xl text-maple flex items-center gap-2">
                    <img 
                      src="https://customer-assets.emergentagent.com/job_a4409994-4d52-461a-a69f-c0a0fac9b743/artifacts/use9xfmg_LOGO_Sercovier-innGeo.png" 
                      alt="Sercovier-innGéo" 
                      className="h-8 w-auto"
                    />
                    Estimation des Coûts
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {/* Distance Info */}
                  <div className="bg-cream p-4 rounded-lg border border-maple/20">
                    <h4 className="font-heading text-lg text-maple mb-2">Distance Calculée</h4>
                    <p className="font-body text-charcoal">
                      <span className="font-bold">{result.distance_km} km</span> aller simple
                    </p>
                    <p className="font-body text-charcoal">
                      <span className="font-bold">{result.distance_km_round_trip} km</span> aller-retour
                    </p>
                  </div>

                  {/* Option 1: innGéo */}
                  <div className="bg-maple/10 p-5 rounded-lg border-2 border-maple">
                    <h4 className="font-heading text-xl text-maple mb-3">
                      Option 1: Relevés par innGéo
                    </h4>
                    <p className="font-body text-sm text-charcoal/70 mb-3">
                      Distance + coût par entaille
                    </p>
                    <div className="price-range text-center py-3 bg-cream rounded-lg" data-testid="ingeo-price">
                      {result.ingeo_cost_min.toFixed(2)} $ — {result.ingeo_cost_max.toFixed(2)} $
                    </div>
                  </div>

                  {/* Option 2: Client */}
                  <div className="bg-honey/20 p-5 rounded-lg border-2 border-honey">
                    <h4 className="font-heading text-xl text-maple mb-3">
                      Option 2: Relevés par le Client
                    </h4>
                    <p className="font-body text-sm text-charcoal/70 mb-3">
                      Coût par entaille uniquement
                    </p>
                    <div className="price-range text-center py-3 bg-cream rounded-lg" data-testid="client-price">
                      {result.client_cost_min.toFixed(2)} $ — {result.client_cost_max.toFixed(2)} $
                    </div>
                  </div>

                  {/* PDF Status */}
                  {result.pdf_sent && (
                    <div className="bg-green-100 p-4 rounded-lg border border-green-500 flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <p className="font-body text-green-800 text-sm">
                        Le PDF d'estimation a été envoyé pour révision.
                      </p>
                    </div>
                  )}

                  <p className="font-body text-xs text-charcoal/60 text-center pt-4 leading-relaxed">
                    * {settings?.disclaimer_text || "Cette évaluation est approximative pour des fins d'évaluation du budget. Le coût réel est calculé en fonction du pied linéaire de tubulure relevé, soit 0,025$/pied linéaire si c'est le client qui fait lui-même les relevés, ou 0,03$/pied linéaire plus le déplacement si c'est innGéo qui fait les relevés. Si nous devons venir sur place, les frais applicables sont de 0,75$/km (aller-retour)."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="card-maple animate-slide-in animate-delay-200 opacity-80" data-testid="empty-results">
                <CardContent className="py-16 text-center">
                  <img 
                    src="https://customer-assets.emergentagent.com/job_a4409994-4d52-461a-a69f-c0a0fac9b743/artifacts/use9xfmg_LOGO_Sercovier-innGeo.png" 
                    alt="Sercovier-innGéo" 
                    className="h-16 w-auto mx-auto mb-4 opacity-30"
                  />
                  <h3 className="font-heading text-xl text-maple/50 mb-2">
                    Votre Estimation
                  </h3>
                  <p className="font-body text-charcoal/50">
                    Remplissez le formulaire pour obtenir une estimation des coûts.
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Info Card */}
            <Card className="bg-cream border-2 border-honey/50 animate-slide-in animate-delay-300">
              <CardContent className="py-5">
                <h4 className="font-heading text-lg text-honey mb-2">Comment ça fonctionne?</h4>
                <ul className="font-body text-sm text-charcoal/80 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-honey font-bold">1.</span>
                    Remplissez vos informations et l'adresse de l'érablière
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-honey font-bold">2.</span>
                    La distance est calculée automatiquement
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-honey font-bold">3.</span>
                    Recevez deux options de coûts selon vos besoins
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-maple text-cream py-6 mt-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="font-body text-sm opacity-80">
            © 2024 innGéo - Soumission automatique
          </p>
        </div>
      </footer>
    </div>
  );
}
