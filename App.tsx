import React, { useState, useEffect, useRef } from 'react';
import { Order, OrderStatus, ServiceOption, PromoBanner } from './types';
import { 
  OMAN_PHONE_PREFIX, 
  OFFICIAL_WHATSAPP_NUMBER, 
  CAR_MAKES, 
  CAR_MODELS_MAP, 
  CYLINDER_OPTIONS, 
  SERVICES, 
  PROMO_BANNERS, 
  INITIAL_ORDERS,
  OMAN_LOCATIONS
} from './constants';
import { diagnoseCarIssue, DiagnosisResult } from './services/geminiService';

export default function App() {
  // --- State Management ---
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('autocare_orders');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('autocare_auth') === 'true';
  });
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem('autocare_username') || 'Guest User';
  });
  const [userPhone, setUserPhone] = useState<string>(() => {
    return localStorage.getItem('autocare_phone') || '';
  });
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [nameInput, setNameInput] = useState<string>('');
  const [otpInput, setOtpInput] = useState<string>('');
  const [isOtpSent, setIsOtpSent] = useState<boolean>(false);
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Navigation & View State
  // 'home' | 'request_wizard' | 'live_status' | 'admin_dashboard' | 'admin_set_price'
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedService, setSelectedService] = useState<ServiceOption | null>(null);
  const [activeOrderForClient, setActiveOrderForClient] = useState<Order | null>(null);
  const [selectedOrderForAdmin, setSelectedOrderForAdmin] = useState<Order | null>(null);

  // Wizard Form State
  const [wizardStep, setWizardStep] = useState<number>(1); // 1: Make, 2: Model, 3: Cylinder & Location
  const [searchMakeQuery, setSearchMakeQuery] = useState<string>('');
  const [selectedMake, setSelectedMake] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedCylinder, setSelectedCylinder] = useState<string>('');
  const [specialNotes, setSpecialNotes] = useState<string>('');
  
  // Location State (Mock GPS)
  const [gpsCoordinates, setGpsCoordinates] = useState<{ lat: number; lng: number }>({ lat: 23.5859, lng: 58.3829 });
  const [gpsAddress, setGpsAddress] = useState<string>('Al Khuwair South, Muscat, Oman');
  const [isLocating, setIsLocating] = useState<boolean>(false);

  // Admin Pricing State
  const [adminPriceInput, setAdminPriceInput] = useState<string>('');
  const [adminPriceError, setAdminPriceError] = useState<string>('');

  // AI Diagnosis State
  const [aiDiagnosis, setAiDiagnosis] = useState<DiagnosisResult | null>(null);
  const [isLoadingDiagnosis, setIsLoadingDiagnosis] = useState<boolean>(false);

  // Promo Banner Carousel State
  const [currentPromoIndex, setCurrentPromoIndex] = useState<number>(0);

  // Notification Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('autocare_orders', JSON.stringify(orders));
  }, [orders]);

  // Auto-rotate promo banner
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPromoIndex((prev) => (prev + 1) % PROMO_BANNERS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Check for active client order on mount or when orders change
  useEffect(() => {
    if (isAuthenticated && userPhone) {
      const active = orders.find(
        (o) => o.clientPhone === userPhone && o.status !== 'Accepted'
      );
      setActiveOrderForClient(active || null);
    }
  }, [orders, isAuthenticated, userPhone]);

  // --- Helper Functions ---
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Mock GPS Locator
  const handleRequestGPS = () => {
    setIsLocating(true);
    showToast('Requesting high-accuracy GPS coordinates...', 'info');
    
    setTimeout(() => {
      try {
        // Pick a random realistic Oman location
        const randomLoc = OMAN_LOCATIONS[Math.floor(Math.random() * OMAN_LOCATIONS.length)];
        setGpsCoordinates({ lat: randomLoc.lat, lng: randomLoc.lng });
        setGpsAddress(randomLoc.address);
        setIsLocating(false);
        showToast('GPS Location captured successfully!', 'success');
      } catch (err) {
        setIsLocating(false);
        showToast('Failed to access GPS hardware. Using default Muscat coordinates.', 'error');
      }
    }, 1500);
  };

  // --- Authentication Logic ---
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!nameInput.trim()) {
      setAuthError('Please enter your full name.');
      return;
    }

    // Oman phone validation: exactly 8 digits
    const phoneRegex = /^[0-9]{8}$/;
    if (!phoneRegex.test(phoneInput)) {
      setAuthError('Oman phone number must be exactly 8 digits (e.g., 91234567).');
      return;
    }

    // Generate a random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(otp);
    setIsOtpSent(true);
    showToast(`SMS OTP Sent to +968 ${phoneInput}! (Code: ${otp})`, 'success');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (otpInput === generatedOtp || otpInput === '123456') { // Allow 123456 as universal bypass for testing
      localStorage.setItem('autocare_auth', 'true');
      localStorage.setItem('autocare_username', nameInput);
      localStorage.setItem('autocare_phone', phoneInput);
      setIsAuthenticated(true);
      setUserName(nameInput);
      setUserPhone(phoneInput);
      showToast('Authenticated successfully!', 'success');
      setCurrentView('home');
    } else {
      setAuthError('Invalid 6-digit verification code. Please try again.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('autocare_auth');
    localStorage.removeItem('autocare_username');
    localStorage.removeItem('autocare_phone');
    setIsAuthenticated(false);
    setUserName('Guest User');
    setUserPhone('');
    setPhoneInput('');
    setNameInput('');
    setOtpInput('');
    setIsOtpSent(false);
    setActiveOrderForClient(null);
    setCurrentView('home');
    showToast('Logged out successfully.', 'info');
  };

  // --- Client Booking Wizard Logic ---
  const handleStartBooking = (service: ServiceOption) => {
    if (!isAuthenticated) {
      showToast('Please log in to request a service.', 'error');
      return;
    }
    if (activeOrderForClient) {
      showToast('You already have an active service request in progress.', 'info');
      setCurrentView('live_status');
      return;
    }
    setSelectedService(service);
    setWizardStep(1);
    setSelectedMake('');
    setSelectedModel('');
    setSelectedCylinder('');
    setSearchMakeQuery('');
    setSpecialNotes('');
    // Trigger initial GPS capture
    handleRequestGPS();
    setCurrentView('request_wizard');
  };

  const handleSelectMake = (make: string) => {
    setSelectedMake(make);
    setSearchMakeQuery(make);
    setSelectedModel(''); // Reset model on make change
    setWizardStep(2);
  };

  const handleSelectModel = (model: string) => {
    setSelectedModel(model);
    setWizardStep(3);
  };

  const handleSelectCylinder = (cylinder: string) => {
    setSelectedCylinder(cylinder);
  };

  const handleBackStep = () => {
    if (wizardStep > 1) {
      setWizardStep(wizardStep - 1);
    }
  };

  const handleNextStep = () => {
    if (wizardStep === 1 && !selectedMake) {
      showToast('Please select or search for a car brand.', 'error');
      return;
    }
    if (wizardStep === 2 && !selectedModel) {
      showToast('Please select your car model.', 'error');
      return;
    }
    if (wizardStep < 3) {
      setWizardStep(wizardStep + 1);
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedMake || !selectedModel || !selectedCylinder || !selectedService) {
      showToast('Please complete all vehicle configuration steps.', 'error');
      return;
    }

    const compositeCarDetails = `${selectedMake} ${selectedModel} (${selectedCylinder})`;
    const newOrderId = `AC-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: Order = {
      id: newOrderId,
      clientName: userName,
      clientPhone: userPhone,
      carMake: selectedMake,
      carModel: selectedModel,
      cylinderCount: selectedCylinder,
      serviceType: selectedService.title,
      specialNotes: specialNotes,
      latitude: gpsCoordinates.lat,
      longitude: gpsCoordinates.lng,
      address: gpsAddress,
      status: 'Received',
      createdAt: new Date().toISOString()
    };

    // Add to local state
    const updatedOrders = [newOrder, ...orders];
    setOrders(updatedOrders);
    setActiveOrderForClient(newOrder);
    
    showToast('Request submitted successfully!', 'success');
    setCurrentView('live_status');

    // Trigger background AI diagnosis to assist the technician
    setIsLoadingDiagnosis(true);
    try {
      const diagnosis = await diagnoseCarIssue(compositeCarDetails, selectedService.title, specialNotes);
      setAiDiagnosis(diagnosis);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingDiagnosis(false);
    }
  };

  // --- Admin Terminal Logic ---
  const handleAdminSelectOrder = async (order: Order) => {
    setSelectedOrderForAdmin(order);
    setAdminPriceInput('');
    setAdminPriceError('');
    
    // Update status to 'Evaluating' immediately when technician opens it
    if (order.status === 'Received') {
      const updated = orders.map(o => 
        o.id === order.id ? { ...o, status: 'Evaluating' as OrderStatus } : o
      );
      setOrders(updated);
      // Update local selection reference
      setSelectedOrderForAdmin({ ...order, status: 'Evaluating' });
      showToast(`Order ${order.id} status updated to Evaluating.`, 'info');
    }

    // Fetch AI diagnosis for this order
    setIsLoadingDiagnosis(true);
    try {
      const composite = `${order.carMake} ${order.carModel} (${order.cylinderCount})`;
      const diagnosis = await diagnoseCarIssue(composite, order.serviceType, order.specialNotes);
      setAiDiagnosis(diagnosis);
    } catch (err) {
      setAiDiagnosis(null);
    } finally {
      setIsLoadingDiagnosis(false);
    }

    setCurrentView('admin_set_price');
  };

  const handleSendPrice = () => {
    if (!selectedOrderForAdmin) return;
    
    const price = parseFloat(adminPriceInput);
    if (isNaN(price) || price <= 0) {
      setAdminPriceError('Please enter a valid positive price in OMR.');
      return;
    }

    const updated = orders.map(o => 
      o.id === selectedOrderForAdmin.id 
        ? { ...o, status: 'Proposed' as OrderStatus, proposedPrice: price } 
        : o
    );
    setOrders(updated);
    showToast(`Price of OMR ${price} proposed to client.`, 'success');
    setCurrentView('admin_dashboard');
    setSelectedOrderForAdmin(null);
  };

  const handleQuickIncrement = (amount: number) => {
    const current = parseFloat(adminPriceInput) || 0;
    setAdminPriceInput((current + amount).toString());
  };

  // --- WhatsApp Integration & Acceptance ---
  const handleAcceptAndLaunchWhatsApp = (order: Order) => {
    // 1. Update status to 'Accepted' in local database
    const updated = orders.map(o => 
      o.id === order.id ? { ...o, status: 'Accepted' as OrderStatus } : o
    );
    setOrders(updated);
    setActiveOrderForClient(null); // Clear active order view since it is completed/accepted

    // 2. Construct structured message payload with OMR currency
    const compositeCar = `${order.carMake} ${order.carModel} (${order.cylinderCount})`;
    const messageText = `🚗 *AutoCare OnDemand - Confirmation of Price Acceptance* 🛠️\n\n` +
      `📦 *Order ID:* #${order.id}\n` +
      `🚘 *Car Model:* ${compositeCar}\n` +
      `🔧 *Service Type:* ${order.serviceType}\n` +
      `💰 *Agreed Price:* OMR ${order.proposedPrice}\n\n` +
      `📍 *Direct Client GPS Route on Google Maps:* \n` +
      `https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`;

    const encodedMessage = encodeURIComponent(messageText);
    
    // Explicitly target the official Oman technician number: +968 79942007
    const whatsappUrl = `https://wa.me/96879942007?text=${encodedMessage}`;

    // 3. Open external application
    showToast('Redirecting to WhatsApp (+968 79942007) to contact the technician...', 'success');
    setTimeout(() => {
      window.open(whatsappUrl, '_blank');
    }, 1200);
  };

  // Filtered car brands for autocomplete
  const filteredMakes = CAR_MAKES.filter(make => 
    make.toLowerCase().includes(searchMakeQuery.toLowerCase())
  );

  // Count active orders for admin dashboard
  const pendingCount = orders.filter(o => o.status === 'Received').length;
  const inProgressCount = orders.filter(o => o.status === 'Evaluating' || o.status === 'Proposed').length;

  return (
    <div className="min-h-screen bg-darkBg text-gray-100 flex flex-col max-w-md mx-auto border-x border-slate-800 shadow-2xl relative">
      
      {/* --- Global Toast Notification --- */}
      {toast && (
        <div className="absolute top-4 left-4 right-4 z-50 animate-bounce">
          <div className={`p-4 rounded-xl shadow-lg flex items-center space-x-3 border ${
            toast.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
            toast.type === 'error' ? 'bg-rose-950 border-rose-500 text-rose-200' :
            'bg-slate-900 border-cyan-500 text-cyan-200'
          }`}>
            <i className={`fas ${
              toast.type === 'success' ? 'fa-check-circle text-emerald-400' :
              toast.type === 'error' ? 'fa-exclamation-triangle text-rose-400' :
              'fa-info-circle text-cyan-400'
            } text-xl`}></i>
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}

      {/* --- Header --- */}
      <header className="bg-darkCard border-b border-slate-800 px-4 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center space-x-2" onClick={() => setCurrentView('home')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 flex items-center justify-center shadow-lg cursor-pointer">
            <i className="fas fa-car-wrench text-darkBg text-lg font-bold"></i>
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white cursor-pointer">
              AutoCare <span className="text-primaryCyan">OnDemand</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-semibold tracking-widest uppercase">Oman Premium Service</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Admin Terminal Quick Access */}
          <button 
            onClick={() => setCurrentView(currentView === 'admin_dashboard' ? 'home' : 'admin_dashboard')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center space-x-1 border border-slate-700 transition-all"
            title="Admin Terminal"
          >
            <i className="fas fa-user-shield text-accentOrange"></i>
            <span>{currentView === 'admin_dashboard' ? 'Client App' : 'Admin'}</span>
          </button>

          {isAuthenticated && (
            <button 
              onClick={handleLogout}
              className="p-2 rounded-lg bg-slate-800/50 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition-colors"
              title="Logout"
            >
              <i className="fas fa-sign-out-alt text-sm"></i>
            </button>
          )}
        </div>
      </header>

      {/* --- Main Content Area --- */}
      <main className="flex-1 overflow-y-auto pb-24">

        {/* --- VIEW: AUTHENTICATION (Oman Phone Login) --- */}
        {!isAuthenticated && (
          <div className="p-6 flex flex-col justify-center min-h-[80vh]">
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-400 flex items-center justify-center shadow-xl">
                <i className="fas fa-shield-halved text-darkBg text-3xl"></i>
              </div>
              <h2 className="text-2xl font-extrabold text-white">Welcome to AutoCare</h2>
              <p className="text-slate-400 text-sm mt-2">Premium on-demand car maintenance at your home or office in Oman.</p>
            </div>

            <div className="bg-darkCard border border-slate-800 rounded-2xl p-6 shadow-xl">
              {!isOtpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Your Full Name</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-3.5 text-slate-500">
                        <i className="fas fa-user"></i>
                      </span>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. Ahmed Al-Balushi"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full bg-darkBg border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-primaryCyan text-sm transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Oman Phone Number</label>
                    <div className="flex space-x-2">
                      <div className="bg-darkBg border border-slate-800 rounded-xl px-3.5 py-3 text-slate-300 font-bold text-sm flex items-center space-x-1">
                        <span className="text-xs">🇴🇲</span>
                        <span>{OMAN_PHONE_PREFIX}</span>
                      </div>
                      <div className="relative flex-1">
                        <input 
                          type="tel"
                          required
                          maxLength={8}
                          placeholder="9XXXXXXX"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-darkBg border border-slate-800 rounded-xl py-3 px-4 text-white placeholder-slate-600 focus:outline-none focus:border-primaryCyan text-sm font-mono tracking-widest transition-colors"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">Must be exactly 8 digits starting with 9 or 7.</p>
                  </div>

                  {authError && (
                    <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
                      <i className="fas fa-exclamation-circle"></i>
                      <span>{authError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-primaryCyan hover:bg-primaryCyanHover text-darkBg font-extrabold text-sm tracking-wider uppercase shadow-lg shadow-cyan-500/10 transition-all flex items-center justify-center space-x-2"
                  >
                    <span>Send Verification OTP</span>
                    <i className="fas fa-arrow-right"></i>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="text-center mb-2">
                    <p className="text-xs text-slate-400">We sent a 6-digit verification code to</p>
                    <p className="text-sm font-bold text-primaryCyan mt-0.5">{OMAN_PHONE_PREFIX} {phoneInput}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 text-center">Enter 6-Digit OTP</label>
                    <input 
                      type="text"
                      required
                      maxLength={6}
                      placeholder="0 0 0 0 0 0"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-darkBg border border-slate-800 rounded-xl py-3.5 px-4 text-white text-center placeholder-slate-700 focus:outline-none focus:border-primaryCyan text-xl font-mono tracking-[0.5em] transition-colors"
                    />
                  </div>

                  {authError && (
                    <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
                      <i className="fas fa-exclamation-circle"></i>
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center">
                    <p className="text-[11px] text-slate-400">Demo SMS Bypass Code:</p>
                    <p className="text-sm font-mono font-bold text-amber-400 mt-0.5">{generatedOtp} <span className="text-slate-500 font-normal text-xs">(or 123456)</span></p>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setIsOtpSent(false)}
                      className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-[2] py-3 rounded-xl bg-primaryCyan hover:bg-primaryCyanHover text-darkBg font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-cyan-500/10 transition-all"
                    >
                      Verify & Login
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* --- VIEW: CLIENT HOME SCREEN --- */}
        {isAuthenticated && currentView === 'home' && (
          <div className="p-4 space-y-6">
            
            {/* Welcome Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">Welcome back,</p>
                <h2 className="text-xl font-extrabold text-white flex items-center space-x-1.5">
                  <span>{userName}</span>
                  <span className="text-lg">👋</span>
                </h2>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-full px-3 py-1 flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Muscat Active</span>
              </div>
            </div>

            {/* Active Order Status Anchor Badge */}
            {activeOrderForClient && (
              <div 
                onClick={() => setCurrentView('live_status')}
                className="bg-gradient-to-r from-cyan-950 to-slate-900 border border-cyan-500/30 rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:border-cyan-400 transition-all shadow-lg shadow-cyan-500/5 group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-primaryCyan">
                    <i className="fas fa-spinner fa-spin"></i>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-primaryCyan uppercase tracking-wider">Active Request</span>
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-[9px] font-bold text-primaryCyan">
                        {activeOrderForClient.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 font-medium">
                      {activeOrderForClient.carMake} {activeOrderForClient.carModel}
                    </p>
                  </div>
                </div>
                <div className="text-right flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-400 group-hover:text-primaryCyan transition-colors">Track</span>
                  <i className="fas fa-chevron-right text-xs text-slate-500 group-hover:text-primaryCyan transition-colors"></i>
                </div>
              </div>
            )}

            {/* Promo Banner Carousel */}
            <div className="relative overflow-hidden rounded-2xl bg-darkCard border border-slate-800 h-36 shadow-xl">
              {PROMO_BANNERS.map((promo, idx) => (
                <div
                  key={promo.id}
                  className={`absolute inset-0 p-5 flex flex-col justify-between bg-gradient-to-r ${promo.gradient} transition-opacity duration-700 ${
                    idx === currentPromoIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[9px] font-extrabold text-white tracking-wider uppercase">
                      {promo.badge}
                    </span>
                    <div className="flex space-x-1">
                      {PROMO_BANNERS.map((_, dotIdx) => (
                        <span 
                          key={dotIdx} 
                          className={`w-1.5 h-1.5 rounded-full transition-all ${
                            dotIdx === currentPromoIndex ? 'bg-primaryCyan w-3' : 'bg-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white leading-tight">{promo.title}</h3>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">{promo.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Services Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Select On-Demand Service</h3>
                <span className="text-xs text-primaryCyan font-semibold">At Your Location</span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {SERVICES.map((service) => (
                  <div
                    key={service.id}
                    onClick={() => handleStartBooking(service)}
                    className="bg-darkCard border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex items-start space-x-4 cursor-pointer transition-all hover:translate-y-[-2px] group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-800/80 flex items-center justify-center text-primaryCyan group-hover:bg-primaryCyan group-hover:text-darkBg transition-all shadow-inner">
                      <i className={`fas ${service.icon} text-xl`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h4 className="text-sm font-bold text-white group-hover:text-primaryCyan transition-colors truncate">
                          {service.title}
                        </h4>
                        <span className="text-[11px] font-bold text-accentOrange bg-accentOrange/10 px-2 py-0.5 rounded-md whitespace-nowrap">
                          {service.basePriceEstimate}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {service.description}
                      </p>
                      <div className="mt-3 flex items-center space-x-1 text-[11px] font-bold text-primaryCyan">
                        <span>Book Now</span>
                        <i className="fas fa-arrow-right text-[9px] transition-transform group-hover:translate-x-1"></i>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trust Badges */}
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 grid grid-cols-3 gap-2 text-center">
              <div className="space-y-1">
                <i className="fas fa-truck-fast text-primaryCyan text-lg"></i>
                <p className="text-[10px] font-bold text-slate-300">Fast Dispatch</p>
                <p className="text-[9px] text-slate-500">Under 45 Mins</p>
              </div>
              <div className="space-y-1 border-x border-slate-800/80">
                <i className="fas fa-user-check text-primaryCyan text-lg"></i>
                <p className="text-[10px] font-bold text-slate-300">Certified Techs</p>
                <p className="text-[9px] text-slate-500">Omani Experts</p>
              </div>
              <div className="space-y-1">
                <i className="fas fa-shield-heart text-primaryCyan text-lg"></i>
                <p className="text-[10px] font-bold text-slate-300">100% Safe</p>
                <p className="text-[9px] text-slate-500">Warranty Backed</p>
              </div>
            </div>

          </div>
        )}

        {/* --- VIEW: REQUEST DETAILS SCREEN (3-Stage Cascading Vehicle Wizard) --- */}
        {isAuthenticated && currentView === 'request_wizard' && selectedService && (
          <div className="p-4 space-y-6">
            
            {/* Wizard Header */}
            <div className="flex items-center justify-between">
              <button 
                onClick={() => setCurrentView('home')}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <i className="fas fa-arrow-left text-xs"></i>
              </button>
              <div className="text-center">
                <span className="text-[10px] font-bold text-primaryCyan uppercase tracking-widest">New Booking</span>
                <h3 className="text-sm font-extrabold text-white truncate max-w-[200px]">{selectedService.title}</h3>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-primaryCyan">
                {wizardStep}/3
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-primaryCyan h-full transition-all duration-300"
                style={{ width: `${(wizardStep / 3) * 100}%` }}
              />
            </div>

            {/* STEP 1: Car Make Autocomplete Search */}
            {wizardStep === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h4 className="text-base font-extrabold text-white">Step 1: Select Car Brand</h4>
                  <p className="text-xs text-slate-400 mt-1">Search or select from popular global automotive brands in Oman.</p>
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-3.5 text-slate-500">
                    <i className="fas fa-search"></i>
                  </span>
                  <input 
                    type="text"
                    placeholder="Type brand (e.g. Toyota, Lexus, BMW)..."
                    value={searchMakeQuery}
                    onChange={(e) => {
                      setSearchMakeQuery(e.target.value);
                      setSelectedMake(''); // Reset selection if typing
                    }}
                    className="w-full bg-darkCard border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-primaryCyan text-sm transition-colors"
                  />
                  {searchMakeQuery && !selectedMake && (
                    <button 
                      onClick={() => setSearchMakeQuery('')}
                      className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                    >
                      <i className="fas fa-times-circle"></i>
                    </button>
                  )}
                </div>

                {/* Autocomplete Overlay / List */}
                <div className="bg-darkCard border border-slate-800 rounded-xl max-h-60 overflow-y-auto divide-y divide-slate-800/50">
                  {filteredMakes.length > 0 ? (
                    filteredMakes.map((make) => (
                      <div
                        key={make}
                        onClick={() => handleSelectMake(make)}
                        className={`p-3.5 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                          selectedMake === make ? 'bg-primaryCyan/10 text-primaryCyan font-bold' : 'hover:bg-slate-800/50 text-slate-300'
                        }`}
                      >
                        <span>{make}</span>
                        {selectedMake === make && <i className="fas fa-check text-xs"></i>}
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No matching brands found. You can still type and proceed.
                    </div>
                  )}
                </div>

                {searchMakeQuery && !CAR_MAKES.includes(searchMakeQuery) && (
                  <button
                    onClick={() => handleSelectMake(searchMakeQuery)}
                    className="w-full p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center space-x-2 border border-slate-700"
                  >
                    <span>Use custom brand: "{searchMakeQuery}"</span>
                    <i className="fas fa-plus-circle text-primaryCyan"></i>
                  </button>
                )}
              </div>
            )}

            {/* STEP 2: Conditional Model Selection */}
            {wizardStep === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h4 className="text-base font-extrabold text-white">Step 2: Select {selectedMake} Model</h4>
                  <p className="text-xs text-slate-400 mt-1">Choose the specific model matching your vehicle brand.</p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-400">Selected Brand:</span>
                    <span className="text-xs font-bold text-primaryCyan">{selectedMake}</span>
                  </div>
                  <button 
                    onClick={() => setWizardStep(1)}
                    className="text-[11px] font-bold text-accentOrange hover:underline"
                  >
                    Change Brand
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {(CAR_MODELS_MAP[selectedMake] || ['Other Model']).map((model) => (
                    <div
                      key={model}
                      onClick={() => handleSelectModel(model)}
                      className={`p-3 rounded-xl border text-center cursor-pointer transition-all text-xs font-bold ${
                        selectedModel === model 
                          ? 'bg-primaryCyan/10 border-primaryCyan text-primaryCyan shadow-md' 
                          : 'bg-darkCard border-slate-800 hover:border-slate-700 text-slate-300'
                      }`}
                    >
                      {model}
                    </div>
                  ))}
                </div>

                {/* Custom Model Input */}
                <div className="pt-2">
                  <p className="text-xs text-slate-500 mb-2">Don't see your model? Type it below:</p>
                  <div className="flex space-x-2">
                    <input 
                      type="text"
                      placeholder="Enter custom model name..."
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="flex-1 bg-darkCard border border-slate-800 rounded-xl py-2.5 px-4 text-white placeholder-slate-600 focus:outline-none focus:border-primaryCyan text-xs"
                    />
                    {selectedModel && (
                      <button
                        onClick={() => setWizardStep(3)}
                        className="px-4 rounded-xl bg-primaryCyan text-darkBg font-bold text-xs"
                      >
                        Confirm
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Cylinder Configuration & Location */}
            {wizardStep === 3 && (
              <div className="space-y-5 animate-fadeIn">
                <div>
                  <h4 className="text-base font-extrabold text-white">Step 3: Engine & Location</h4>
                  <p className="text-xs text-slate-400 mt-1">Engine cylinder count determines oil capacity and filter specifications.</p>
                </div>

                {/* Vehicle Summary Badge */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Vehicle:</span>
                  <span className="font-bold text-primaryCyan">{selectedMake} {selectedModel}</span>
                  <button 
                    onClick={() => setWizardStep(2)}
                    className="text-[10px] font-bold text-accentOrange hover:underline"
                  >
                    Edit
                  </button>
                </div>

                {/* Cylinder Horizontal Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Cylinder Count</label>
                  <div className="flex flex-wrap gap-2">
                    {CYLINDER_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleSelectCylinder(option)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                          selectedCylinder === option
                            ? 'bg-primaryCyan text-darkBg border-primaryCyan shadow-lg shadow-cyan-500/10'
                            : 'bg-darkCard border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Special Notes */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Special Notes / Instructions</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Parked in basement, bring specific oil brand, or describe battery symptoms..."
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    className="w-full bg-darkCard border border-slate-800 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-primaryCyan text-xs resize-none"
                  />
                </div>

                {/* Embedded Map Component (Mock GPS Preview) */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Service Location (Oman GPS)</label>
                    <button
                      type="button"
                      onClick={handleRequestGPS}
                      disabled={isLocating}
                      className="text-xs font-bold text-primaryCyan flex items-center space-x-1 hover:underline"
                    >
                      <i className={`fas fa-location-crosshairs ${isLocating ? 'animate-spin' : ''}`}></i>
                      <span>{isLocating ? 'Locating...' : 'Recalibrate'}</span>
                    </button>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
                    {/* Mock Map Visual */}
                    <div className="h-24 bg-slate-950 rounded-lg relative overflow-hidden border border-slate-800 flex items-center justify-center">
                      {/* Grid lines to simulate map */}
                      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]"></div>
                      
                      {/* Radar pulse */}
                      <div className="absolute w-12 h-12 rounded-full bg-cyan-500/20 animate-ping"></div>
                      <div className="absolute w-6 h-6 rounded-full bg-cyan-500/40 animate-pulse"></div>
                      <div className="relative z-10 text-center">
                        <i className="fas fa-map-marker-alt text-primaryCyan text-2xl drop-shadow-lg"></i>
                        <p className="text-[9px] font-mono text-slate-400 mt-1">GPS: {gpsCoordinates.lat.toFixed(4)}, {gpsCoordinates.lng.toFixed(4)}</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <i className="fas fa-map-pin text-accentOrange mt-0.5 text-xs"></i>
                      <p className="text-xs text-slate-300 leading-relaxed font-medium">{gpsAddress}</p>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="button"
                  onClick={handleSubmitRequest}
                  disabled={!selectedCylinder}
                  className={`w-full py-3.5 rounded-xl font-extrabold text-sm tracking-wider uppercase shadow-lg transition-all flex items-center justify-center space-x-2 ${
                    selectedCylinder 
                      ? 'bg-primaryCyan hover:bg-primaryCyanHover text-darkBg shadow-cyan-500/10' 
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <i className="fas fa-paper-plane"></i>
                  <span>Submit Request to Technician</span>
                </button>
              </div>
            )}

            {/* Wizard Navigation Buttons */}
            <div className="flex space-x-3 pt-2">
              {wizardStep > 1 && (
                <button
                  type="button"
                  onClick={handleBackStep}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Back
                </button>
              )}
              {wizardStep < 3 && (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 py-3 rounded-xl bg-primaryCyan hover:bg-primaryCyanHover text-darkBg font-extrabold text-xs uppercase tracking-wider transition-colors"
                >
                  Next Step
                </button>
              )}
            </div>

          </div>
        )}

        {/* --- VIEW: LIVE REQUEST STATUS SCREEN (Real-Time Stream) --- */}
        {isAuthenticated && currentView === 'live_status' && activeOrderForClient && (
          <div className="p-4 space-y-6">
            
            {/* Status Header */}
            <div className="flex items-center justify-between">
              <button 
                onClick={() => setCurrentView('home')}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <i className="fas fa-home text-xs"></i>
              </button>
              <div className="text-center">
                <span className="text-[10px] font-bold text-primaryCyan uppercase tracking-widest">Live Tracking</span>
                <h3 className="text-sm font-extrabold text-white">Order #{activeOrderForClient.id}</h3>
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <i className="fas fa-circle-notch fa-spin text-xs"></i>
              </div>
            </div>

            {/* Vehicle & Service Summary Card */}
            <div className="bg-darkCard border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Details</span>
                  <h4 className="text-base font-extrabold text-white mt-0.5">
                    {activeOrderForClient.carMake} {activeOrderForClient.carModel}
                  </h4>
                  <p className="text-xs text-slate-400">{activeOrderForClient.cylinderCount}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold text-primaryCyan">
                  {activeOrderForClient.status}
                </span>
              </div>

              <div className="border-t border-slate-800/80 pt-3 flex justify-between items-center text-xs">
                <span className="text-slate-400">Service:</span>
                <span className="font-bold text-slate-200">{activeOrderForClient.serviceType}</span>
              </div>

              {activeOrderForClient.specialNotes && (
                <div className="bg-slate-900/50 rounded-xl p-2.5 text-xs text-slate-400 italic">
                  "{activeOrderForClient.specialNotes}"
                </div>
              )}
            </div>

            {/* 3-Step Dynamic Timeline Tracker */}
            <div className="bg-darkCard border border-slate-800 rounded-2xl p-5 space-y-6 shadow-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Service Progress</h4>
              
              <div className="relative pl-8 space-y-8">
                {/* Vertical Line */}
                <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-slate-800"></div>

                {/* Step 1: Request Received */}
                <div className="relative">
                  <div className={`absolute -left-8 w-7.5 h-7.5 rounded-full flex items-center justify-center text-xs ${
                    ['Received', 'Evaluating', 'Proposed', 'Accepted'].includes(activeOrderForClient.status)
                      ? 'bg-emerald-500 text-darkBg font-bold'
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    <i className="fas fa-check text-[10px]"></i>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Request Received</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">Your maintenance request has been logged in our system.</p>
                  </div>
                </div>

                {/* Step 2: Evaluating Request */}
                <div className="relative">
                  <div className={`absolute -left-8 w-7.5 h-7.5 rounded-full flex items-center justify-center text-xs ${
                    ['Evaluating', 'Proposed', 'Accepted'].includes(activeOrderForClient.status)
                      ? 'bg-emerald-500 text-darkBg font-bold'
                      : activeOrderForClient.status === 'Received'
                      ? 'bg-cyan-500/20 text-primaryCyan border border-cyan-500/50 animate-pulse'
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    {activeOrderForClient.status === 'Received' ? (
                      <i className="fas fa-spinner fa-spin text-[10px]"></i>
                    ) : (
                      <i className="fas fa-check text-[10px]"></i>
                    )}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Evaluating Request</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {activeOrderForClient.status === 'Received' 
                        ? 'Technician is reviewing your vehicle specifications...' 
                        : 'Technician has reviewed and is preparing the price proposal.'}
                    </p>
                  </div>
                </div>

                {/* Step 3: Price Proposed */}
                <div className="relative">
                  <div className={`absolute -left-8 w-7.5 h-7.5 rounded-full flex items-center justify-center text-xs ${
                    ['Proposed', 'Accepted'].includes(activeOrderForClient.status)
                      ? 'bg-emerald-500 text-darkBg font-bold'
                      : activeOrderForClient.status === 'Evaluating'
                      ? 'bg-cyan-500/20 text-primaryCyan border border-cyan-500/50 animate-pulse'
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    {activeOrderForClient.status === 'Evaluating' ? (
                      <i className="fas fa-spinner fa-spin text-[10px]"></i>
                    ) : ['Proposed', 'Accepted'].includes(activeOrderForClient.status) ? (
                      <i className="fas fa-check text-[10px]"></i>
                    ) : (
                      <i className="fas fa-clock text-[10px]"></i>
                    )}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Price Proposed</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {activeOrderForClient.status === 'Proposed' || activeOrderForClient.status === 'Accepted'
                        ? 'Technician has proposed a final guaranteed price.' 
                        : 'Awaiting final price proposal from the technician.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Price Proposal & Call to Action */}
            {activeOrderForClient.status === 'Proposed' && activeOrderForClient.proposedPrice && (
              <div className="bg-gradient-to-b from-slate-900 to-darkCard border border-primaryCyan/30 rounded-2xl p-5 space-y-4 shadow-xl animate-fadeIn">
                <div className="text-center space-y-1">
                  <span className="text-[10px] font-bold text-primaryCyan uppercase tracking-widest">Guaranteed Price Proposal</span>
                  <div className="text-3xl font-extrabold text-white">
                    OMR {activeOrderForClient.proposedPrice.toFixed(2)}
                  </div>
                  <p className="text-xs text-slate-400">Includes all parts, labor, and mobile dispatch fee.</p>
                </div>

                {/* AI Smart Diagnosis Insights */}
                {aiDiagnosis && (
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-primaryCyan">
                      <i className="fas fa-robot"></i>
                      <span>Gemini Smart Diagnosis Insights</span>
                    </div>
                    <div className="space-y-1.5 text-[11px] text-slate-300">
                      <p><strong className="text-slate-400">Urgency:</strong> <span className="text-accentOrange font-bold">{aiDiagnosis.urgencyLevel}</span></p>
                      <p><strong className="text-slate-400">Key Inspection Points:</strong></p>
                      <ul className="list-disc list-inside pl-1 space-y-0.5 text-slate-400">
                        {aiDiagnosis.possibleCauses.map((cause, i) => (
                          <li key={i}>{cause}</li>
                        ))}
                      </ul>
                      <p className="text-slate-400 italic mt-1">"{aiDiagnosis.technicianAdvice}"</p>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/20 text-[11px] text-amber-300 flex items-start space-x-2">
                  <i className="fas fa-info-circle mt-0.5"></i>
                  <span>Accepting this price will instantly open WhatsApp to coordinate the technician's arrival time.</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleAcceptAndLaunchWhatsApp(activeOrderForClient)}
                  className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-darkBg font-extrabold text-sm tracking-wider uppercase shadow-lg shadow-emerald-500/10 transition-all flex items-center justify-center space-x-2"
                >
                  <i className="fab fa-whatsapp text-lg"></i>
                  <span>Accept Price & Proceed to WhatsApp</span>
                </button>
              </div>
            )}

            {/* Waiting State Message */}
            {activeOrderForClient.status !== 'Proposed' && (
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-800 flex items-center justify-center text-primaryCyan">
                  <i className="fas fa-hourglass-half animate-spin"></i>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Awaiting Price Proposal</h4>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Our technician is currently calculating the exact price for your {activeOrderForClient.carMake} {activeOrderForClient.carModel}. This usually takes less than 5 minutes.
                  </p>
                </div>
              </div>
            )}

          </div>
        )}

        {/* --- VIEW: ADMIN / TECHNICIAN TERMINAL FLOW --- */}
        {currentView === 'admin_dashboard' && (
          <div className="p-4 space-y-6">
            
            {/* Admin Header */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-accentOrange uppercase tracking-widest">Technician Terminal</span>
                <h2 className="text-lg font-extrabold text-white">Active Orders Queue</h2>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-full px-3 py-1 flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-accentOrange animate-pulse"></span>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Oman Dispatch</span>
              </div>
            </div>

            {/* Real-time Counters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-darkCard border border-slate-800 rounded-2xl p-4 text-center space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Review</span>
                <div className="text-2xl font-extrabold text-accentOrange">{pendingCount}</div>
              </div>
              <div className="bg-darkCard border border-slate-800 rounded-2xl p-4 text-center space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">In Progress</span>
                <div className="text-2xl font-extrabold text-primaryCyan">{inProgressCount}</div>
              </div>
            </div>

            {/* Queue List */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Incoming Requests</h3>

              {orders.length === 0 ? (
                <div className="bg-darkCard border border-slate-800 rounded-2xl p-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-slate-800 flex items-center justify-center text-slate-600">
                    <i className="fas fa-check-double text-lg"></i>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-300">You're all caught up</h4>
                    <p className="text-xs text-slate-500 mt-1">No active orders in the queue right now.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      onClick={() => handleAdminSelectOrder(order)}
                      className="bg-darkCard border border-slate-800 hover:border-slate-700 rounded-2xl p-4 space-y-3 cursor-pointer transition-all hover:translate-y-[-1px]"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-extrabold text-white">#{order.id}</span>
                            <span className="text-[10px] text-slate-500">• {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <h4 className="text-sm font-bold text-primaryCyan mt-1">
                            {order.carMake} {order.carModel}
                          </h4>
                          <p className="text-xs text-slate-400">{order.cylinderCount}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          order.status === 'Received' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          order.status === 'Evaluating' ? 'bg-cyan-500/10 text-primaryCyan border border-cyan-500/20' :
                          order.status === 'Proposed' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                          'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {order.status}
                        </span>
                      </div>

                      <div className="border-t border-slate-800/80 pt-2.5 flex justify-between items-center text-xs">
                        <span className="text-slate-400">Service:</span>
                        <span className="font-bold text-slate-300 truncate max-w-[200px]">{order.serviceType}</span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate max-w-[180px]">📍 {order.address}</span>
                        {order.proposedPrice && (
                          <span className="font-bold text-accentOrange">OMR {order.proposedPrice}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* --- VIEW: ADMIN SET SERVICE PRICE SCREEN --- */}
        {currentView === 'admin_set_price' && selectedOrderForAdmin && (
          <div className="p-4 space-y-6">
            
            {/* Set Price Header */}
            <div className="flex items-center justify-between">
              <button 
                onClick={() => setCurrentView('admin_dashboard')}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <i className="fas fa-arrow-left text-xs"></i>
              </button>
              <div className="text-center">
                <span className="text-[10px] font-bold text-accentOrange uppercase tracking-widest">Price Proposal</span>
                <h3 className="text-sm font-extrabold text-white">Order #{selectedOrderForAdmin.id}</h3>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-accentOrange">
                <i className="fas fa-calculator"></i>
              </div>
            </div>

            {/* Customer & Vehicle Details Card */}
            <div className="bg-darkCard border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Customer & Vehicle</h4>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-slate-500">Client Name</p>
                  <p className="font-bold text-white mt-0.5">{selectedOrderForAdmin.clientName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Phone Number</p>
                  <p className="font-bold text-white mt-0.5">{OMAN_PHONE_PREFIX} {selectedOrderForAdmin.clientPhone}</p>
                </div>
                <div className="col-span-2 border-t border-slate-800/80 pt-2 mt-1">
                  <p className="text-slate-500">Vehicle Composite</p>
                  <p className="font-bold text-primaryCyan mt-0.5">
                    {selectedOrderForAdmin.carMake} {selectedOrderForAdmin.carModel} ({selectedOrderForAdmin.cylinderCount})
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Requested Service</p>
                  <p className="font-bold text-white mt-0.5">{selectedOrderForAdmin.serviceType}</p>
                </div>
              </div>

              {selectedOrderForAdmin.specialNotes && (
                <div className="bg-slate-900/50 rounded-xl p-2.5 text-xs text-slate-400 italic">
                  "{selectedOrderForAdmin.specialNotes}"
                </div>
              )}

              <div className="bg-slate-900/50 rounded-xl p-2.5 text-xs text-slate-400 flex items-start space-x-2">
                <i className="fas fa-map-marker-alt text-accentOrange mt-0.5"></i>
                <div>
                  <p className="font-bold text-slate-300">GPS Coordinates</p>
                  <p className="text-[10px] font-mono text-slate-500">{selectedOrderForAdmin.latitude}, {selectedOrderForAdmin.longitude}</p>
                  <p className="mt-0.5 text-slate-400">{selectedOrderForAdmin.address}</p>
                </div>
              </div>
            </div>

            {/* AI Smart Diagnosis Insights */}
            {isLoadingDiagnosis ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 text-center space-y-2">
                <i className="fas fa-robot fa-spin text-primaryCyan text-lg"></i>
                <p className="text-xs text-slate-400">Gemini is analyzing vehicle specifications & generating diagnosis...</p>
              </div>
            ) : aiDiagnosis ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-primaryCyan">
                  <i className="fas fa-robot"></i>
                  <span>Gemini Smart Diagnosis & Pricing Recommendation</span>
                </div>
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Recommended Price Range:</span>
                    <span className="font-bold text-emerald-400">{aiDiagnosis.estimatedCostRange}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Urgency Level:</span>
                    <span className="font-bold text-accentOrange">{aiDiagnosis.urgencyLevel}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-1">Possible Causes / Inspection Points:</span>
                    <ul className="list-disc list-inside pl-1 space-y-0.5 text-slate-400 text-[11px]">
                      {aiDiagnosis.possibleCauses.map((cause, i) => (
                        <li key={i}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-slate-400 italic text-[11px] border-t border-slate-800/80 pt-2 mt-1">
                    "{aiDiagnosis.technicianAdvice}"
                  </p>
                </div>
              </div>
            ) : null}

            {/* Price Input Form */}
            <div className="bg-darkCard border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">Set Service Price (OMR)</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-slate-400 font-bold text-sm">OMR</span>
                  <input 
                    type="number"
                    placeholder="0.00"
                    value={adminPriceInput}
                    onChange={(e) => setAdminPriceInput(e.target.value)}
                    className="w-full bg-darkBg border border-slate-800 rounded-xl py-3 pl-14 pr-4 text-white placeholder-slate-700 focus:outline-none focus:border-accentOrange text-lg font-bold transition-colors"
                  />
                </div>
                {adminPriceError && (
                  <p className="text-xs text-rose-400 font-medium">{adminPriceError}</p>
                )}
              </div>

              {/* Quick Increment Buttons */}
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => handleQuickIncrement(10)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
                >
                  +10 OMR
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickIncrement(20)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
                >
                  +20 OMR
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickIncrement(50)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
                >
                  +50 OMR
                </button>
              </div>

              {/* Warning Alert Banner */}
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/20 text-[11px] text-amber-300 flex items-start space-x-2">
                <i className="fas fa-exclamation-triangle mt-0.5"></i>
                <span>Once sent, the client must accept this price before a technician is dispatched.</span>
              </div>

              {/* Send Price Button */}
              <button
                type="button"
                onClick={handleSendPrice}
                className="w-full py-3.5 rounded-xl bg-accentOrange hover:bg-orange-600 text-white font-extrabold text-sm tracking-wider uppercase shadow-lg shadow-orange-500/10 transition-all flex items-center justify-center space-x-2"
              >
                <i className="fas fa-paper-plane"></i>
                <span>Send Price Proposal</span>
              </button>
            </div>

          </div>
        )}

      </main>

      {/* --- Bottom Navigation Bar (Client Only) --- */}
      {isAuthenticated && currentView !== 'admin_dashboard' && currentView !== 'admin_set_price' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-darkCard/95 backdrop-blur-md border-t border-slate-800 px-6 py-3 flex justify-around items-center z-40">
          <button 
            onClick={() => setCurrentView('home')}
            className={`flex flex-col items-center space-y-1 transition-colors ${
              currentView === 'home' ? 'text-primaryCyan' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <i className="fas fa-home text-lg"></i>
            <span className="text-[10px] font-bold uppercase tracking-wider">Home</span>
          </button>

          <button 
            onClick={() => {
              if (activeOrderForClient) {
                setCurrentView('live_status');
              } else {
                showToast('No active service request. Select a service to start.', 'info');
              }
            }}
            className={`flex flex-col items-center space-y-1 transition-colors relative ${
              currentView === 'live_status' ? 'text-primaryCyan' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <i className="fas fa-route text-lg"></i>
            <span className="text-[10px] font-bold uppercase tracking-wider">Track</span>
            {activeOrderForClient && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            )}
          </button>

          <button 
            onClick={() => {
              // Quick trigger for standard oil change
              handleStartBooking(SERVICES[0]);
            }}
            className="flex flex-col items-center space-y-1 text-slate-500 hover:text-slate-300"
          >
            <i className="fas fa-plus-circle text-lg"></i>
            <span className="text-[10px] font-bold uppercase tracking-wider">Book</span>
          </button>
        </nav>
      )}

    </div>
  );
}
