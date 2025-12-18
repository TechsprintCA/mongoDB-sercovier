from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import asyncio
import openrouteservice
from geopy.geocoders import Nominatim
import resend
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
import io
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize APIs
ORS_API_KEY = os.environ.get('OPENROUTESERVICE_API_KEY')
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'ingeo2024')

if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# Initialize ORS client
ors_client = None
if ORS_API_KEY:
    ors_client = openrouteservice.Client(key=ORS_API_KEY)

# Create the main app
app = FastAPI(title="Calculateur Devis Érablière", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBasic()

# ================== MODELS ==================

class Settings(BaseModel):
    settings_id: str = Field(default="main_settings")
    base_address: str = Field(default="123 Rue Principale, Québec, QC")
    rate_per_km: float = Field(default=0.75)
    ingeo_min_per_tap: float = Field(default=0.15)
    ingeo_max_per_tap: float = Field(default=0.27)
    client_min_per_tap: float = Field(default=0.13)
    client_max_per_tap: float = Field(default=0.23)
    base_lat: Optional[float] = None
    base_lon: Optional[float] = None
    notification_email: str = Field(default="info@sercovier.ca")
    sender_email: str = Field(default="onboarding@resend.dev")
    resend_api_key: Optional[str] = None
    openrouteservice_api_key: Optional[str] = None
    disclaimer_text: str = Field(default="Cette évaluation est approximative pour des fins d'évaluation du budget. Le coût réel est calculé en fonction du pied linéaire de tubulure relevé, soit 0,025$/pied linéaire si c'est le client qui fait lui-même les relevés, ou 0,03$/pied linéaire plus le déplacement si c'est innGéo qui fait les relevés. Si nous devons venir sur place, les frais applicables sont de 0,75$/km (aller-retour).")

class SettingsUpdate(BaseModel):
    base_address: Optional[str] = None
    rate_per_km: Optional[float] = None
    ingeo_min_per_tap: Optional[float] = None
    ingeo_max_per_tap: Optional[float] = None
    client_min_per_tap: Optional[float] = None
    client_max_per_tap: Optional[float] = None
    notification_email: Optional[str] = None
    sender_email: Optional[str] = None
    resend_api_key: Optional[str] = None
    openrouteservice_api_key: Optional[str] = None
    disclaimer_text: Optional[str] = None

class QuoteRequest(BaseModel):
    client_name: str
    maple_grove_name: str
    phone: str
    email: EmailStr
    maple_grove_address: str
    num_taps: int

class QuoteResult(BaseModel):
    quote_id: str
    client_name: str
    maple_grove_name: str
    phone: str
    email: str
    maple_grove_address: str
    num_taps: int
    distance_km: float
    distance_km_round_trip: float
    ingeo_cost_min: float
    ingeo_cost_max: float
    client_cost_min: float
    client_cost_max: float
    created_at: str
    pdf_sent: bool = False

class AdminLogin(BaseModel):
    password: str

class GeocodeRequest(BaseModel):
    address: str

class GeocodeResponse(BaseModel):
    latitude: float
    longitude: float
    full_address: str

# ================== HELPERS ==================

def geocode_address_sync(address: str):
    """Geocode address using Nominatim with retry logic"""
    geolocator = Nominatim(user_agent="erabliere_calculator_quebec_v2")
    search_query = f"{address}, Québec, Canada"
    
    # Try up to 3 times with increasing timeout
    for attempt in range(3):
        try:
            timeout = 15 + (attempt * 10)  # 15s, 25s, 35s
            location = geolocator.geocode(search_query, timeout=timeout)
            if location:
                return location.latitude, location.longitude, location.address
        except Exception as e:
            logger.warning(f"Geocoding attempt {attempt + 1} failed: {e}")
            if attempt == 2:
                raise ValueError(f"Impossible de géocoder l'adresse après 3 tentatives: {address}")
    
    raise ValueError(f"Adresse non trouvée: {address}")

def calculate_distance_sync(origin_coords, dest_coords, api_key: str = None):
    """Calculate distance using OpenRouteService"""
    # Use provided API key or fallback to environment variable
    key_to_use = api_key or ORS_API_KEY
    if not key_to_use:
        raise ValueError("OpenRouteService API non configuré")
    
    # Create client with the appropriate key
    client = openrouteservice.Client(key=key_to_use)
    
    coords = [
        [origin_coords[1], origin_coords[0]],  # [lon, lat]
        [dest_coords[1], dest_coords[0]]
    ]
    
    routes = client.directions(
        coordinates=coords,
        profile='driving-car',
        format='geojson'
    )
    
    if not routes.get('features') or len(routes['features']) == 0:
        raise ValueError("Impossible de calculer la route")
    
    distance_meters = routes['features'][0]['properties']['segments'][0]['distance']
    return distance_meters / 1000  # Convert to km

def generate_pdf(quote: dict) -> bytes:
    """Generate PDF quote document"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch)
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#5A3A1A'),
        alignment=TA_CENTER,
        spaceAfter=20
    )
    
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Normal'],
        fontSize=14,
        textColor=colors.HexColor('#C6924B'),
        alignment=TA_CENTER,
        spaceAfter=30
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#5A3A1A'),
        spaceBefore=20,
        spaceAfter=10
    )
    
    normal_style = ParagraphStyle(
        'CustomNormal',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.HexColor('#1C1C1C'),
        spaceAfter=6
    )
    
    elements = []
    
    # Title
    elements.append(Paragraph("ESTIMATION DES COÛTS D'ÉVALUATION", title_style))
    elements.append(Paragraph("Services d'évaluation géomatique d'érablière", subtitle_style))
    elements.append(Spacer(1, 20))
    
    # Client info
    elements.append(Paragraph("INFORMATIONS DU CLIENT", heading_style))
    
    client_data = [
        ['Nom:', quote['client_name']],
        ['Érablière:', quote['maple_grove_name']],
        ['Téléphone:', quote['phone']],
        ['Courriel:', quote['email']],
        ['Adresse:', quote['maple_grove_address']],
        ['Nombre d\'entailles:', str(quote['num_taps'])]
    ]
    
    client_table = Table(client_data, colWidths=[2*inch, 4*inch])
    client_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F3E8D3')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#1C1C1C')),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#5A3A1A')),
        ('PADDING', (0, 0), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(client_table)
    elements.append(Spacer(1, 20))
    
    # Distance info
    elements.append(Paragraph("CALCUL DE LA DISTANCE", heading_style))
    elements.append(Paragraph(f"Distance aller simple: {quote['distance_km']:.1f} km", normal_style))
    elements.append(Paragraph(f"Distance aller-retour: {quote['distance_km_round_trip']:.1f} km", normal_style))
    elements.append(Spacer(1, 20))
    
    # Cost estimates
    elements.append(Paragraph("ESTIMATION DES COÛTS", heading_style))
    
    cost_data = [
        ['Option', 'Coût Minimum', 'Coût Maximum'],
        ['Option 1: Relevés par innGéo', f"{quote['ingeo_cost_min']:.2f} $", f"{quote['ingeo_cost_max']:.2f} $"],
        ['Option 2: Relevés par le client', f"{quote['client_cost_min']:.2f} $", f"{quote['client_cost_max']:.2f} $"]
    ]
    
    cost_table = Table(cost_data, colWidths=[3*inch, 1.5*inch, 1.5*inch])
    cost_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#5A3A1A')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#FAF8F3')),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F3E8D3')),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.HexColor('#1C1C1C')),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#5A3A1A')),
        ('PADDING', (0, 0), (-1, -1), 10),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(cost_table)
    elements.append(Spacer(1, 30))
    
    # Footer
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.HexColor('#5A3A1A'),
        alignment=TA_CENTER
    )
    elements.append(Paragraph("Cette estimation est approximative et peut varier selon les conditions du terrain.", footer_style))
    elements.append(Paragraph(f"Généré le {quote['created_at']}", footer_style))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

async def send_quote_email(quote: dict, pdf_bytes: bytes, notification_email: str, sender_email: str, api_key: str):
    """Send quote email with PDF attachment"""
    if not api_key:
        logger.warning("Resend API key not configured, skipping email")
        return False
    
    # Set the API key for this request
    resend.api_key = api_key
    
    pdf_base64 = base64.b64encode(pdf_bytes).decode('utf-8')
    
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #FAF8F3;">
        <h1 style="color: #5A3A1A; text-align: center;">Nouvelle Demande d'Évaluation</h1>
        <div style="background-color: #F3E8D3; padding: 20px; border: 2px solid #5A3A1A; border-radius: 8px;">
            <h2 style="color: #C6924B;">Informations du Client</h2>
            <p><strong>Nom:</strong> {quote['client_name']}</p>
            <p><strong>Érablière:</strong> {quote['maple_grove_name']}</p>
            <p><strong>Téléphone:</strong> {quote['phone']}</p>
            <p><strong>Courriel:</strong> {quote['email']}</p>
            <p><strong>Adresse:</strong> {quote['maple_grove_address']}</p>
            <p><strong>Nombre d'entailles:</strong> {quote['num_taps']}</p>
            
            <h2 style="color: #C6924B; margin-top: 20px;">Estimation des Coûts</h2>
            <p><strong>Distance aller-retour:</strong> {quote['distance_km_round_trip']:.1f} km</p>
            <p><strong>Option 1 (innGéo):</strong> {quote['ingeo_cost_min']:.2f}$ - {quote['ingeo_cost_max']:.2f}$</p>
            <p><strong>Option 2 (Client):</strong> {quote['client_cost_min']:.2f}$ - {quote['client_cost_max']:.2f}$</p>
        </div>
        <p style="text-align: center; color: #5A3A1A; margin-top: 20px;">
            Le PDF détaillé est joint à ce courriel.
        </p>
    </div>
    """
    
    params = {
        "from": sender_email,
        "to": [notification_email],
        "subject": f"Nouvelle demande d'évaluation - {quote['maple_grove_name']}",
        "html": html_content,
        "attachments": [
            {
                "filename": f"devis_{quote['quote_id']}.pdf",
                "content": pdf_base64
            }
        ]
    }
    
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent successfully to {notification_email} from {sender_email}: {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False

# ================== ROUTES ==================

@api_router.get("/")
async def root():
    return {"message": "Calculateur Devis Érablière API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Admin authentication
@api_router.post("/admin/login")
async def admin_login(login: AdminLogin):
    if login.password == ADMIN_PASSWORD:
        return {"success": True, "message": "Authentification réussie"}
    raise HTTPException(status_code=401, detail="Mot de passe incorrect")

# Settings endpoints
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    settings = await db.settings.find_one({"settings_id": "main_settings"}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = Settings()
        await db.settings.insert_one(default_settings.model_dump())
        return default_settings
    return Settings(**settings)

@api_router.put("/settings", response_model=Settings)
async def update_settings(update: SettingsUpdate):
    # Get current settings
    current = await db.settings.find_one({"settings_id": "main_settings"}, {"_id": 0})
    if not current:
        current = Settings().model_dump()
    
    # Update with new values
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    
    # If base_address changed, geocode it
    if "base_address" in update_dict and update_dict["base_address"]:
        try:
            lat, lon, _ = await asyncio.to_thread(geocode_address_sync, update_dict["base_address"])
            update_dict["base_lat"] = lat
            update_dict["base_lon"] = lon
        except Exception as e:
            logger.warning(f"Could not geocode base address: {e}")
    
    current.update(update_dict)
    
    await db.settings.update_one(
        {"settings_id": "main_settings"},
        {"$set": current},
        upsert=True
    )
    
    return Settings(**current)

# Geocode endpoint
@api_router.post("/geocode", response_model=GeocodeResponse)
async def geocode(request: GeocodeRequest):
    try:
        lat, lon, full_address = await asyncio.to_thread(geocode_address_sync, request.address)
        return GeocodeResponse(latitude=lat, longitude=lon, full_address=full_address)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Quote calculation endpoint
@api_router.post("/quote", response_model=QuoteResult)
async def calculate_quote(request: QuoteRequest):
    # Get settings
    settings = await db.settings.find_one({"settings_id": "main_settings"}, {"_id": 0})
    if not settings:
        settings = Settings().model_dump()
    
    try:
        # Geocode maple grove address
        grove_lat, grove_lon, _ = await asyncio.to_thread(geocode_address_sync, request.maple_grove_address)
        
        # Get or geocode base address
        if settings.get("base_lat") and settings.get("base_lon"):
            base_lat, base_lon = settings["base_lat"], settings["base_lon"]
        else:
            base_lat, base_lon, _ = await asyncio.to_thread(geocode_address_sync, settings["base_address"])
            # Save geocoded base address
            await db.settings.update_one(
                {"settings_id": "main_settings"},
                {"$set": {"base_lat": base_lat, "base_lon": base_lon}},
                upsert=True
            )
        
        # Calculate distance
        ors_key = settings.get("openrouteservice_api_key") or ORS_API_KEY
        distance_km = await asyncio.to_thread(
            calculate_distance_sync,
            (base_lat, base_lon),
            (grove_lat, grove_lon),
            ors_key
        )
        distance_km_round_trip = distance_km * 2
        
    except Exception as e:
        logger.error(f"Distance calculation error: {e}")
        raise HTTPException(status_code=400, detail=f"Erreur de calcul de distance: {str(e)}")
    
    # Calculate costs
    rate_per_km = settings.get("rate_per_km", 0.75)
    ingeo_min = settings.get("ingeo_min_per_tap", 0.15)
    ingeo_max = settings.get("ingeo_max_per_tap", 0.27)
    client_min = settings.get("client_min_per_tap", 0.13)
    client_max = settings.get("client_max_per_tap", 0.23)
    
    km_cost = distance_km_round_trip * rate_per_km
    
    # Option 1: innGéo (distance + taps)
    ingeo_cost_min = km_cost + (request.num_taps * ingeo_min)
    ingeo_cost_max = km_cost + (request.num_taps * ingeo_max)
    
    # Option 2: Client (taps only)
    client_cost_min = request.num_taps * client_min
    client_cost_max = request.num_taps * client_max
    
    # Create quote result
    quote_id = str(uuid.uuid4())[:8]
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")
    
    quote_data = {
        "quote_id": quote_id,
        "client_name": request.client_name,
        "maple_grove_name": request.maple_grove_name,
        "phone": request.phone,
        "email": request.email,
        "maple_grove_address": request.maple_grove_address,
        "num_taps": request.num_taps,
        "distance_km": round(distance_km, 2),
        "distance_km_round_trip": round(distance_km_round_trip, 2),
        "ingeo_cost_min": round(ingeo_cost_min, 2),
        "ingeo_cost_max": round(ingeo_cost_max, 2),
        "client_cost_min": round(client_cost_min, 2),
        "client_cost_max": round(client_cost_max, 2),
        "created_at": created_at,
        "pdf_sent": False
    }
    
    # Generate PDF
    try:
        pdf_bytes = generate_pdf(quote_data)
    except Exception as e:
        logger.error(f"PDF generation error: {e}")
        pdf_bytes = None
    
    # Send email
    notification_email = settings.get("notification_email", "info@sercovier.ca")
    sender_email = settings.get("sender_email", SENDER_EMAIL)
    resend_key = settings.get("resend_api_key") or RESEND_API_KEY
    
    if pdf_bytes:
        try:
            email_sent = await send_quote_email(quote_data, pdf_bytes, notification_email, sender_email, resend_key)
            quote_data["pdf_sent"] = email_sent
        except Exception as e:
            logger.error(f"Email sending error: {e}")
    
    # Save to database
    await db.quotes.insert_one(quote_data)
    
    return QuoteResult(**quote_data)

# Get all quotes (for admin)
@api_router.get("/quotes", response_model=List[QuoteResult])
async def get_quotes():
    quotes = await db.quotes.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [QuoteResult(**q) for q in quotes]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
