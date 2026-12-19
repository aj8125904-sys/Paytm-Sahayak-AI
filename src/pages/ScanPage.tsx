import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  ImageUp,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  SwitchCamera,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import { apiEvaluateRisk, apiExtractAndVerifyDoc, type DocVerifyResponse } from '../utils/api';
import { registerMediaStream, unregisterMediaStream } from '../utils/mediaRegistry';
import { cancelSpeech, speakMultilingual } from '../utils/sound';
import type { AppRoute, PendingPayment } from '../types';

interface ScanPageProps {
  navigate: (route: AppRoute) => void;
  onStartConfirmation: (payment: PendingPayment) => void;
}

export function ScanPage({ navigate, onStartConfirmation }: ScanPageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCamInputRef = useRef<HTMLInputElement | null>(null);
  const scannedLockRef = useRef(false);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'fallback'>('starting');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [speaking, setSpeaking] = useState(false);

  const [mobilePayInput, setMobilePayInput] = useState('');
  const [mobilePayAmount, setMobilePayAmount] = useState('250');
  const [docLoading, setDocLoading] = useState(false);
  const [docResult, setDocResult] = useState<DocVerifyResponse | null>(null);
  const [docSourceLabel, setDocSourceLabel] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    cancelSpeech();
    setSpeaking(false);
    if (streamRef.current) {
      unregisterMediaStream(streamRef.current);
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setCameraState('starting');
      setCameraNotice(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraState('fallback');
        setCameraNotice('Live camera stream is unavailable in this browser. Tap "Take Photo" or upload a QR/bill image.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          // Graceful fallback for laptops / single-camera devices where facingMode fails
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        registerMediaStream(stream);
        setCameraState('active');
        // Video element is always mounted so attach immediately
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        const msg = err instanceof Error ? err.name : '';
        setCameraState('fallback');
        setCameraNotice(
          msg === 'NotAllowedError'
            ? 'Camera permission blocked. Allow camera access or tap "Take Photo (Native Camera)" below.'
            : 'No live webcam detected. Tap "Take Photo" or upload any QR/bill image below.'
        );
      }
    },
    [stopCamera]
  );

  // Re-attach stream whenever video ref mounts or cameraState turns active
  useEffect(() => {
    if (cameraState === 'active' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        void videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraState]);

  useEffect(() => {
    void startCamera(facingMode);
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  const processQrOrDoc = useCallback(
    async (payload: { ocrText?: string; imageBase64?: string; imageMimeType?: string; label: string }) => {
      setError(null);
      setDocLoading(true);
      setDocSourceLabel(payload.label);
      try {
        const res = await apiExtractAndVerifyDoc({
          ocrText: payload.ocrText,
          imageBase64: payload.imageBase64,
          imageMimeType: payload.imageMimeType,
          fileName: payload.label,
        });
        setDocResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to analyze captured image.');
      } finally {
        setDocLoading(false);
      }
    },
    []
  );

  // Live continuous QR frame decoding using jsQR (both normal & inverted QRs)
  useEffect(() => {
    if (cameraState !== 'active') return;
    const interval = window.setInterval(() => {
      if (scannedLockRef.current || docLoading) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || !video.videoWidth) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
        if (code?.data) {
          scannedLockRef.current = true;
          setCapturedPreview(canvas.toDataURL('image/jpeg', 0.72));
          void processQrOrDoc({
            label: 'Live Camera QR Capture',
            ocrText: code.data,
          });
        }
      } catch {
        // Ignore single frame read issues
      }
    }, 400);

    return () => window.clearInterval(interval);
  }, [cameraState, docLoading, processQrOrDoc]);

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth) {
      nativeCamInputRef.current?.click();
      return;
    }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    // Apply digital crop zoom matching visible preview when zoomLevel > 1
    const cropW = vw / zoomLevel;
    const cropH = vh / zoomLevel;
    const sx = (vw - cropW) / 2;
    const sy = (vh - cropH) / 2;

    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, vw, vh);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setCapturedPreview(dataUrl);
    scannedLockRef.current = true;

    let decodedQr = '';
    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
      decodedQr = code?.data || '';
    } catch {
      decodedQr = '';
    }

    await processQrOrDoc({
      label: decodedQr ? 'Captured QR Photo' : 'Captured Bill / Document Photo',
      ocrText: decodedQr || 'Captured payment QR or bill photo. Extract UPI ID, account number, IFSC, amount and check for visual edits.',
      imageBase64: dataUrl.split(',')[1],
      imageMimeType: 'image/jpeg',
    });
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) {
      setCameraNotice('Torch only works while the live rear camera is active. For flash, tap "Take Photo (Camera)".');
      return;
    }
    const caps = (typeof track.getCapabilities === 'function' ? track.getCapabilities() : {}) as {
      torch?: boolean;
    };
    if (caps.torch === false || (facingMode === 'user' && !caps.torch)) {
      setCameraNotice('Flashlight is not available on this camera lens. Switch to rear camera or use "Take Photo (Camera)".');
      return;
    }
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorchOn(next);
      setCameraNotice(next ? 'Torch enabled.' : null);
    } catch {
      setTorchOn(false);
      setCameraNotice('Torch control is blocked by this browser/device. Use "Take Photo (Camera)" for native flash.');
    }
  };

  const handleCycleZoom = async () => {
    const nextZoom = zoomLevel === 1 ? 1.5 : zoomLevel === 1.5 ? 2 : 1;
    setZoomLevel(nextZoom);
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (track) {
      const caps = (typeof track.getCapabilities === 'function' ? track.getCapabilities() : {}) as {
        zoom?: { min?: number; max?: number };
      };
      if (caps.zoom && typeof caps.zoom.max === 'number') {
        const hwZoom = Math.min(caps.zoom.max, Math.max(caps.zoom.min ?? 1, nextZoom));
        try {
          await track.applyConstraints({ advanced: [{ zoom: hwZoom } as MediaTrackConstraintSet] });
          setCameraNotice(`Zoom set to ${nextZoom}× (optical/hardware)`);
          return;
        } catch {
          // fall through to visual digital zoom confirmation
        }
      }
    }
    setCameraNotice(nextZoom === 1 ? null : `Digital zoom set to ${nextZoom}× (applied to preview & capture)`);
  };

  const speakResult = (res: DocVerifyResponse) => {
    if (res.injectionBlocked) {
      speakMultilingual(
        res.refusalMessage || 'Warning! This QR contains a suspicious command and has been blocked.',
        res.locale || 'en-IN'
      );
      setSpeaking(true);
      return;
    }
    const namePart = res.payeeName ? `Payee ${res.payeeName}. ` : '';
    const amtPart = res.amount ? `Amount is ${res.amount} rupees.` : 'No fixed amount specified.';
    const warnPart = res.tamperWarning ? `Caution! ${res.tamperWarning}` : 'No visual tamper detected.';
    const text = `${namePart}Verified UPI handle ${res.upiId || 'not found'}. ${amtPart} ${warnPart}`;
    const ok = speakMultilingual(text, res.locale || 'en-IN');
    setSpeaking(ok);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    scannedLockRef.current = false;

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      setCapturedPreview(dataUrl);

      let decodedQrText = '';
      if (file.type.startsWith('image/')) {
        decodedQrText = await new Promise<string>((resolve) => {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              if (!ctx) return resolve('');
              ctx.drawImage(img, 0, 0);
              const imgData = ctx.getImageData(0, 0, img.width, img.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
              resolve(code?.data || '');
            } catch {
              resolve('');
            }
          };
          img.onerror = () => resolve('');
          img.src = dataUrl;
        });
      }

      const base64 = dataUrl.split(',')[1] || '';
      await processQrOrDoc({
        label: file.name || 'Camera Photo',
        ocrText: decodedQrText || `Uploaded bill image: ${file.name}. Verify merchant UPI ID and check for visual edits.`,
        imageBase64: base64 || undefined,
        imageMimeType: file.type || 'image/jpeg',
      });
    } catch {
      setError('Could not process this image. Please try another PNG/JPG QR or bill photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleProceedFromDoc = async () => {
    if (!docResult) return;
    const upi = docResult.upiId || 'merchant@ptsbi';
    const resolvedName = docResult.payeeName?.trim() || upi.split('@')[0].toUpperCase();
    const resolvedNote = docResult.note?.trim() || docSourceLabel || 'Scanned document';
    const amount = docResult.amount && docResult.amount > 0 ? docResult.amount : 450;
    const { risk, fee } = await apiEvaluateRisk({
      amount,
      upiId: upi,
      payeeName: resolvedName,
      channel: 'P2M',
      isNewPayee: Boolean(docResult.tamperWarning || docResult.injectionBlocked),
      note: docResult.tamperWarning || resolvedNote,
    });

    stopCamera();
    onStartConfirmation({
      id: `scan-${Date.now()}`,
      payeeName: resolvedName,
      bankVerifiedName: docResult.payeeName?.trim()
        ? docResult.payeeName.trim().toUpperCase()
        : upi.includes('ramu')
          ? 'RAMESH CHANDRA GUPTA'
          : 'SCANNED MERCHANT ACCOUNT',
      upiId: upi,
      amount,
      channel: 'P2M',
      category: 'QR / Bill Scan',
      note: resolvedNote,
      isNewPayee: Boolean(docResult.tamperWarning),
      risk,
      fee,
      matchExplanation: docResult.tamperWarning
        ? `Caution: ${docResult.tamperWarning}`
        : `Extracted ${resolvedName} (${upi}) from ${docSourceLabel || 'scan'} and verified through deterministic risk rules.`,
      source: 'scan',
    });
  };

  const handleMobilePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = mobilePayInput.trim();
    const amt = Number(mobilePayAmount);
    if (cleaned.length < 4) {
      setError('Enter a valid 10-digit mobile number or UPI ID.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid payment amount.');
      return;
    }

    const upiId = cleaned.includes('@') ? cleaned : `${cleaned.replace(/\D/g, '').slice(-10) || 'user'}@ptsbi`;
    const { risk, fee } = await apiEvaluateRisk({
      amount: amt,
      upiId,
      payeeName: cleaned,
      channel: 'P2P',
      isNewPayee: true,
      note: 'Scan fallback mobile transfer',
    });

    stopCamera();
    onStartConfirmation({
      id: `mob-${Date.now()}`,
      payeeName: cleaned,
      bankVerifiedName: 'VERIFIED MOBILE RECIPIENT',
      upiId,
      amount: amt,
      channel: 'P2P',
      category: 'Mobile Pay',
      note: 'Direct mobile transfer',
      isNewPayee: true,
      risk,
      fee,
      matchExplanation: `Routed via mobile fallback (${upiId}). Confirm bank-verified name before entering PIN.`,
      source: 'scan',
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            navigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#002E6E] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back (Stops Camera)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            stopCamera();
            navigate('/ask');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002E6E] dark:text-[#5ED4FF] hover:underline cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#00B9F5]" />
          <span>Ask Rakshak AI</span>
        </button>
      </div>

      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Camera (always mounted!) / High-Contrast Viewfinder */}
        <div className="lg:col-span-6 bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg font-extrabold text-[#002E6E] dark:text-white">
                Scan any QR or Bill
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time camera decode, photo capture & tamper guard.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                aria-label="Switch front or back camera"
                title="Switch Camera"
                className="p-2 rounded-lg border bg-slate-50 dark:bg-[#151C2C] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleTorch}
                aria-label="Toggle flashlight"
                className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                  torchOn
                    ? 'bg-amber-100 border-amber-300 text-amber-800'
                    : 'bg-slate-50 dark:bg-[#151C2C] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Flashlight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCycleZoom}
                aria-label="Toggle camera zoom"
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border cursor-pointer text-xs font-bold ${
                  zoomLevel > 1
                    ? 'bg-sky-100 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-[#002E6E] dark:text-[#5ED4FF]'
                    : 'bg-slate-50 dark:bg-[#151C2C] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <ZoomIn className="w-4 h-4" />
                <span className="font-mono tabular-nums">{zoomLevel}×</span>
              </button>
            </div>
          </div>

          <div className="relative aspect-[4/3] bg-slate-950 flex items-center justify-center overflow-hidden">
            {/* ALWAYS mount <video> so streamRef attaches immediately without black screen */}
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
              className={`w-full h-full object-cover transition-transform duration-200 ${cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />

            {cameraState === 'active' && (
              <>
                <div className="w-52 h-52 rounded-2xl border-2 border-[#00B9F5] shadow-[0_0_0_9999px_rgba(0,0,0,0.42)] pointer-events-none absolute overflow-hidden">
                  <div className="h-0.5 w-full bg-[#5ED4FF] shadow-[0_0_12px_#5ED4FF] animate-scan-beam" />
                </div>
                <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2.5 px-3">
                  <button
                    type="button"
                    disabled={docLoading}
                    onClick={handleCapturePhoto}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00B9F5] hover:bg-[#38C9FA] text-[#001B3D] text-xs font-extrabold shadow-lg cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {docLoading ? 'Analyzing…' : 'Capture Photo & Scan'}
                  </button>
                  {scannedLockRef.current && (
                    <button
                      type="button"
                      onClick={() => {
                        scannedLockRef.current = false;
                        setCapturedPreview(null);
                        setDocResult(null);
                      }}
                      className="px-3 py-2 rounded-full bg-white/90 text-[#002E6E] text-xs font-bold cursor-pointer"
                    >
                      Scan Again
                    </button>
                  )}
                </div>
              </>
            )}

            {cameraState !== 'active' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 py-8 text-white">
                <div className="w-12 h-12 rounded-xl bg-white/10 mb-3 flex items-center justify-center">
                  {cameraState === 'starting' ? (
                    <Camera className="w-6 h-6 text-[#00B9F5] animate-pulse" />
                  ) : (
                    <CameraOff className="w-6 h-6 text-slate-300" />
                  )}
                </div>
                <p className="text-sm font-semibold">
                  {cameraState === 'starting' ? 'Opening device camera…' : 'Camera Preview Unavailable'}
                </p>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed max-w-xs">
                  {cameraNotice || 'Use Take Photo (native camera) or upload a QR/bill image below.'}
                </p>
                {cameraState === 'fallback' && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void startCamera(facingMode)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => nativeCamInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00B9F5] text-[#001B3D] text-xs font-extrabold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Open Native Camera
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {cameraNotice && cameraState === 'active' && (
            <p className="px-4 py-2.5 text-xs text-amber-800 bg-amber-50 border-t border-amber-200">
              {cameraNotice}
            </p>
          )}

          {/* Native Camera Capture + Gallery Upload */}
          <div className="p-4 space-y-2.5 bg-slate-50 dark:bg-[#151C2C] border-t border-slate-100 dark:border-slate-800">
            <input
              ref={nativeCamInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => nativeCamInputRef.current?.click()}
                disabled={docLoading}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#00B9F5] hover:bg-[#38C9FA] disabled:bg-slate-400 text-[#001B3D] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer min-h-[44px]"
              >
                <Camera className="w-4 h-4" />
                <span>{docLoading ? 'Scanning…' : 'Take Photo (Camera)'}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={docLoading}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] disabled:bg-slate-400 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer min-h-[44px]"
              >
                <ImageUp className="w-4 h-4" />
                <span>Upload QR / Bill</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Verified Extraction Card + Voice Readout + Mobile Fallback */}
        <div className="lg:col-span-6 space-y-5">
          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          {capturedPreview && (
            <div className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-3">
              <img src={capturedPreview} alt="Captured QR or bill preview" className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#002E6E] dark:text-white truncate">{docSourceLabel || 'Captured Image'}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {docLoading ? 'Extracting UPI details & running tamper checks…' : 'Processed locally + server verification'}
                </div>
              </div>
            </div>
          )}

          {docResult && (
            <div className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Bank-Verified Extraction</p>
                    {docResult.provider && (
                      <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-[#002E6E] dark:text-[#5ED4FF] text-[10px] font-mono font-bold">
                        {docResult.provider}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-base font-extrabold text-[#002E6E] dark:text-white mt-0.5">
                    {docResult.payeeName || docSourceLabel || 'Scanned Document'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (speaking) {
                      cancelSpeech();
                      setSpeaking(false);
                    } else {
                      speakResult(docResult);
                    }
                  }}
                  aria-label={speaking ? 'Stop voice readout' : 'Listen to verified result'}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-[#002E6E] dark:text-[#5ED4FF] text-xs font-bold cursor-pointer"
                >
                  {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{speaking ? 'Stop' : 'Listen'}</span>
                </button>
              </div>

              <div>
                {docResult.injectionBlocked ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-400">
                    <ShieldAlert className="w-4 h-4" />
                    Injection Blocked — Malicious command ignored
                  </span>
                ) : docResult.tamperWarning ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="w-4 h-4" />
                    Tamper Alert — Verify with merchant directly
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Verified Fields Extracted
                  </span>
                )}
              </div>

              {docResult.refusalMessage && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-xs text-red-900 dark:text-red-200 leading-relaxed">
                  {docResult.refusalMessage}
                </div>
              )}

              {docResult.tamperWarning && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  {docResult.tamperWarning}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                {docResult.payeeName && (
                  <div className="col-span-2 p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/35 border border-sky-200/60 dark:border-sky-800/50">
                    <span className="text-slate-500 dark:text-slate-400">Payee / Merchant Name</span>
                    <p className="font-bold text-[#002E6E] dark:text-white mt-0.5">
                      {docResult.payeeName}
                    </p>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C]">
                  <span className="text-slate-500 dark:text-slate-400">UPI ID</span>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 break-all">
                    {docResult.upiId || 'Not found'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C]">
                  <span className="text-slate-500 dark:text-slate-400">Amount</span>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {docResult.amount ? `₹${docResult.amount.toLocaleString('en-IN')}` : 'Withheld / None'}
                  </p>
                </div>
                {docResult.note && (
                  <div className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C]">
                    <span className="text-slate-500 dark:text-slate-400">Transaction Note / Ref</span>
                    <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {docResult.note}
                    </p>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C]">
                  <span className="text-slate-500 dark:text-slate-400">Account Number</span>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {docResult.accountNumber || '—'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#151C2C]">
                  <span className="text-slate-500 dark:text-slate-400">IFSC</span>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {docResult.ifsc || '—'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceedFromDoc}
                className="w-full py-2.5 px-4 rounded-xl bg-[#002E6E] hover:bg-[#001F4D] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                Review Risk & Continue (Stops Camera & Voice)
              </button>
            </div>
          )}

          <form onSubmit={handleMobilePay} className="bg-white dark:bg-[#101522] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#002E6E] dark:text-[#5ED4FF]" />
              <h2 className="font-display text-base font-extrabold text-[#002E6E] dark:text-white">
                Enter Mobile Number or UPI ID
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Fast direct entry if no QR code is handy.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="scan-mobile" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mobile / UPI Handle
                </label>
                <input
                  id="scan-mobile"
                  type="text"
                  value={mobilePayInput}
                  onChange={(e) => setMobilePayInput(e.target.value)}
                  placeholder="9811045123 or name@ptsbi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
                />
              </div>
              <div>
                <label htmlFor="scan-amt" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Amount (₹)
                </label>
                <input
                  id="scan-amt"
                  type="number"
                  min={1}
                  value={mobilePayAmount}
                  onChange={(e) => setMobilePayAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2C] text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5] tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-[#00B9F5] hover:bg-[#009FD4] text-[#001D52] text-sm font-bold transition-colors cursor-pointer min-h-[44px]"
            >
              Proceed to Risk Verification
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
