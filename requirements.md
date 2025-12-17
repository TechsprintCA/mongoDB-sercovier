# Calculateur de Devis pour Érablières - Documentation

## Problème Original

Créer un calculateur de devis pour l'évaluation d'érablières au Québec. L'application doit permettre aux utilisateurs de soumettre les informations de leur érablière et recevoir une estimation des coûts basée sur deux scénarios:

1. **Option 1 (inGéo)**: Relevés effectués par la compagnie - coût basé sur distance aller-retour + coût par entaille
2. **Option 2 (Client)**: Relevés effectués par le client lui-même - coût par entaille uniquement

Une page d'administration permet de configurer les paramètres (adresse de base, taux km, fourchettes de prix).

## Architecture Réalisée

### Backend (FastAPI)
- `/api/health` - Vérification de santé
- `/api/settings` - GET/PUT paramètres de configuration
- `/api/admin/login` - Authentification admin
- `/api/quote` - Calcul du devis avec génération PDF et envoi email
- `/api/geocode` - Géocodage d'adresses

### Frontend (React)
- **QuotePage** (`/`) - Formulaire de devis avec affichage des résultats
- **AdminPage** (`/admin`) - Configuration des paramètres (protégé par mot de passe)

### Base de données (MongoDB)
- Collection `settings` - Paramètres de configuration
- Collection `quotes` - Historique des devis générés

### Intégrations
- **OpenRouteService** - Calcul de distance routière
- **Nominatim** - Géocodage des adresses
- **Resend** - Envoi d'emails avec PDF attaché
- **ReportLab** - Génération de PDF

## Configuration

### Variables d'environnement (.env)
- `OPENROUTESERVICE_API_KEY` - Clé API OpenRouteService
- `RESEND_API_KEY` - Clé API Resend
- `ADMIN_PASSWORD` - Mot de passe admin (défaut: ingeo2024)

### Paramètres configurables (via admin)
- Adresse de base (bureau d'inGéo)
- Taux kilométrique (défaut: 0.75 $/km)
- Prix par entaille Option 1: 0.15$ - 0.27$
- Prix par entaille Option 2: 0.13$ - 0.23$

## Prochaines Étapes Suggérées

1. **Vérifier le domaine Resend** - Pour que les emails soient envoyés correctement à info@sercovier.ca, vérifier le domaine dans le dashboard Resend
2. **Intégration WordPress** - Intégrer via iframe:
   ```html
   <iframe src="https://votre-url.com" width="100%" height="800px"></iframe>
   ```
3. **Personnaliser l'adresse de base** - Configurer la vraie adresse du bureau d'inGéo via /admin
4. **Hébergement** - Options gratuites: Render + MongoDB Atlas, ou déploiement Emergent (50 crédits/mois)
