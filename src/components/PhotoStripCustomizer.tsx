import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Sparkles, Download, Upload, Image as ImageIcon, Palette, 
  RefreshCw, Heart, Layers, Wand2, Volume2, Crop, RotateCw, 
  ZoomIn, ZoomOut, Check, X, Move, ArrowLeftRight, ArrowUpDown, 
  Maximize2 
} from 'lucide-react';
import { 
  GridTypeId, FrameThemeId, GRID_DEFINITIONS, FRAME_THEMES, 
  getFrameOverlayUrl, downloadPhotoStripAsImage, loadSafeImage 
} from '../utils/downloadPhotoStrip';
import { playShutterSound } from '../utils/shutterSound';
import { useStudioConfig, getActivePhotoStripConfig } from '../utils/studioConfigManager';
import { useEscapeKey } from '../hooks/useEscapeKey';

const revokeBlobUrl = (url: string | null | undefined) => {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};

export const PhotoStripCustomizer: React.FC = () => {
  const studioConfig = useStudioConfig();
  const stripConfig = useMemo(() => getActivePhotoStripConfig(studioConfig), [studioConfig]);

  const availableGrids = useMemo(() => {
    const baseKeys = Object.keys(GRID_DEFINITIONS) as GridTypeId[];
    const merged = baseKeys.map((gKey) => {
      const base = GRID_DEFINITIONS[gKey];
      const custom = Array.isArray(stripConfig.grids) ? stripConfig.grids.find((g: any) => g.id === gKey) : null;
      return {
        ...base,
        name: custom?.name || base.name,
        shortLabel: custom?.shortLabel || base.shortLabel,
        sizeLabel: custom?.sizeLabel || base.sizeLabel,
        description: custom?.description || base.description,
        active: custom ? custom.active !== false : true
      };
    });
    const activeOnly = merged.filter((g) => g.active !== false);
    return activeOnly.length > 0 ? activeOnly : [merged[2] || merged[0]];
  }, [stripConfig.grids]);

  const availableThemes = useMemo(() => {
    const merged = FRAME_THEMES.map((base) => {
      const custom = Array.isArray(stripConfig.themes) ? stripConfig.themes.find((t: any) => t.id === base.id) : null;
      return {
        ...base,
        name: custom?.name || base.name,
        badge: custom?.badge || base.badge,
        previewBg: custom?.previewBg || base.previewBg,
        previewTextColor: custom?.previewTextColor || base.previewTextColor,
        borderColor: custom?.borderColor || base.borderColor,
        description: custom?.description || base.description,
        active: custom ? custom.active !== false : true,
        customOverlays: custom?.customOverlays || {}
      };
    });
    const activeOnly = merged.filter((t) => t.active !== false);
    return activeOnly.length > 0 ? activeOnly : [merged[0]];
  }, [stripConfig.themes]);

  const [selectedGrid, setSelectedGrid] = useState<GridTypeId>(() => (stripConfig.defaultGrid as GridTypeId) || 'grid-4-3r');
  const [selectedTheme, setSelectedTheme] = useState<FrameThemeId>(() => (stripConfig.defaultTheme as FrameThemeId) || 'A');
  const [activeFilter, setActiveFilter] = useState<string>('none');
  const [selectedSticker, setSelectedSticker] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  const [downloadedImageUrl, setDownloadedImageUrl] = useState<string | null>(null);

  const triggerShutter = () => {
    if (stripConfig.enableShutterSound !== false) {
      playShutterSound();
    }
  };

  useEffect(() => {
    if (!availableGrids.some((g) => g.id === selectedGrid)) {
      const fallbackGrid = availableGrids.find((g) => g.id === stripConfig.defaultGrid) || availableGrids[0];
      if (fallbackGrid) setSelectedGrid(fallbackGrid.id);
    }
  }, [availableGrids, selectedGrid, stripConfig.defaultGrid]);

  useEffect(() => {
    if (!availableThemes.some((t) => t.id === selectedTheme)) {
      const fallbackTheme = availableThemes.find((t) => t.id === stripConfig.defaultTheme) || availableThemes[0];
      if (fallbackTheme) setSelectedTheme(fallbackTheme.id);
    }
  }, [availableThemes, selectedTheme, stripConfig.defaultTheme]);

  useEffect(() => {
    if (stripConfig.enableFilters === false && activeFilter !== 'none') {
      setActiveFilter('none');
    }
    if (stripConfig.enableStickers === false && selectedSticker !== '') {
      setSelectedSticker('');
    }
  }, [stripConfig.enableFilters, stripConfig.enableStickers, activeFilter, selectedSticker]);

  const defaultSamplePhotos = useMemo(() => (
    Array.isArray((stripConfig as any)?.samplePhotos) && (stripConfig as any).samplePhotos.length > 0
      ? (stripConfig as any).samplePhotos
      : [
          'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80'
        ]
  ), [stripConfig]);

  const [userPhotos, setUserPhotos] = useState<string[]>(defaultSamplePhotos);
  const userPhotosRef = useRef(userPhotos);
  userPhotosRef.current = userPhotos;

  // Sinkronkan foto contoh saat diubah dari Dashboard (kecuali pengguna sedang memakai foto upload lokal blob:)
  useEffect(() => {
    const hasLocalBlob = userPhotosRef.current.some((u) => u && u.startsWith('blob:'));
    if (!hasLocalBlob) {
      setUserPhotos(defaultSamplePhotos);
    }
  }, [defaultSamplePhotos]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const singleReplaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetIndex, setReplaceTargetIndex] = useState<number | null>(null);

  // Manual Crop & Positioning State
  const [cropIndex, setCropIndex] = useState<number | null>(null);
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [cropPanX, setCropPanX] = useState<number>(0);
  const [cropPanY, setCropPanY] = useState<number>(0);
  const [cropRotation, setCropRotation] = useState<number>(0);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgDimensions, setImgDimensions] = useState<{ w: number; h: number } | null>(null);
  useEscapeKey(cropIndex !== null, () => setCropIndex(null));

  useEffect(() => {
    return () => {
      userPhotosRef.current.forEach(revokeBlobUrl);
    };
  }, []);

  useEffect(() => {
    return () => revokeBlobUrl(downloadedImageUrl);
  }, [downloadedImageUrl]);

  const currentGridDef = availableGrids.find((g) => g.id === selectedGrid) || availableGrids[0] || GRID_DEFINITIONS['grid-4-3r'];
  const currentThemeDef = availableThemes.find((t) => t.id === selectedTheme) || availableThemes[0] || FRAME_THEMES[0];
  const overlayImageUrl = (currentThemeDef as any).customOverlays?.[selectedGrid] || getFrameOverlayUrl(selectedGrid, selectedTheme);

  // File Upload Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      triggerShutter();
      const files = Array.from(e.target.files);
      const newUrls = files.map(file => URL.createObjectURL(file as File));
      setUserPhotos(prev => {
        const next = [...newUrls, ...prev].slice(0, 6);
        prev.filter(url => !next.includes(url)).forEach(revokeBlobUrl);
        return next;
      });
    }
  };

  const handleSingleReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (replaceTargetIndex !== null && e.target.files && e.target.files.length > 0) {
      triggerShutter();
      const file = e.target.files[0];
      const newUrl = URL.createObjectURL(file);
      setUserPhotos(prev => {
        const next = [...prev];
        revokeBlobUrl(next[replaceTargetIndex]);
        next[replaceTargetIndex] = newUrl;
        return next;
      });
      setReplaceTargetIndex(null);
    }
  };

  const triggerSingleReplace = (index: number) => {
    setReplaceTargetIndex(index);
    singleReplaceInputRef.current?.click();
  };

  const handleResetPhotos = () => {
    triggerShutter();
    userPhotosRef.current.forEach(revokeBlobUrl);
    setUserPhotos(defaultSamplePhotos);
  };

  const handleOpenCropModal = (index: number) => {
    triggerShutter();
    setCropIndex(index);
    setCropZoom(1);
    setCropPanX(0);
    setCropPanY(0);
    setCropRotation(0);
    setFitMode('cover');
  };

  // Render crop preview on modal canvas
  useEffect(() => {
    if (cropIndex === null) return;
    const canvas = cropCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let isMounted = true;
    const targetSrc = userPhotos[cropIndex] || defaultSamplePhotos[0];

    loadSafeImage(targetSrc).then((img) => {
      if (!isMounted) return;
      setImgDimensions({ w: img.width, h: img.height });

      const targetW = 600;
      const targetH = selectedGrid === 'grid-1-3r' ? 833 : selectedGrid === 'grid-4-3r' ? 756 : 560;
      canvas.width = targetW;
      canvas.height = targetH;

      ctx.clearRect(0, 0, targetW, targetH);
      ctx.save();

      const scaleCover = Math.max(targetW / img.width, targetH / img.height);
      const scaleContain = Math.min(targetW / img.width, targetH / img.height);
      const baseScale = fitMode === 'contain' ? scaleContain : scaleCover;
      const finalScale = baseScale * cropZoom;

      ctx.translate(targetW / 2 + cropPanX, targetH / 2 + cropPanY);
      ctx.rotate((cropRotation * Math.PI) / 180);
      ctx.scale(finalScale, finalScale);

      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    }).catch((err) => {
      console.error('Failed to load crop image:', err);
    });

    return () => {
      isMounted = false;
    };
  }, [cropIndex, cropZoom, cropPanX, cropPanY, cropRotation, fitMode, userPhotos, selectedGrid]);

  const handleSaveCrop = () => {
    const canvas = cropCanvasRef.current;
    if (!canvas || cropIndex === null) return;
    triggerShutter();

    try {
      const croppedDataUrl = canvas.toDataURL('image/png');
      setUserPhotos(prev => {
        const next = [...prev];
        revokeBlobUrl(next[cropIndex]);
        next[cropIndex] = croppedDataUrl;
        return next;
      });
      setCropIndex(null);
      return;
    } catch (err) {
      console.warn('toDataURL fallback:', err);
    }

    try {
      canvas.toBlob((blob) => {
        if (blob) {
          const blobUrl = URL.createObjectURL(blob);
          setUserPhotos(prev => {
            const next = [...prev];
            revokeBlobUrl(next[cropIndex]);
            next[cropIndex] = blobUrl;
            return next;
          });
          setCropIndex(null);
        }
      }, 'image/png');
    } catch (err2) {
      console.error('Crop save error:', err2);
    }
  };

  // Drag handlers for crop modal
  const handleStartDrag = (clientX: number, clientY: number) => {
    setIsDragging(true);
    setDragStart({ x: clientX - cropPanX, y: clientY - cropPanY });
  };

  const handleMoveDrag = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    setCropPanX(clientX - dragStart.x);
    setCropPanY(clientY - dragStart.y);
  };

  const handleEndDrag = () => setIsDragging(false);

  // Download Handler
  const handleDownloadPNG = async () => {
    triggerShutter();
    setIsDownloading(true);
    setDownloadSuccess(false);
    try {
      const result = await downloadPhotoStripAsImage({
        gridType: selectedGrid,
        frameTheme: selectedTheme,
        photos: userPhotos,
        filterStyle: activeFilter,
        sticker: selectedSticker,
        customOverlayUrl: overlayImageUrl
      });
      setIsDownloading(false);
      if (result.success) {
        setDownloadSuccess(true);
        setDownloadedImageUrl(result.blobUrl || result.dataUrl || null);
        setTimeout(() => setDownloadSuccess(false), 8000);
      } else {
        alert('Mohon maaf, terjadi kendala saat mengunduh gambar. Silakan coba kembali.');
      }
    } catch (e) {
      console.error(e);
      setIsDownloading(false);
      alert('Terjadi kesalahan saat memproses gambar.');
    }
  };

  if (stripConfig.active === false) {
    return (
      <section className="py-12 px-4 max-w-3xl mx-auto text-center space-y-4">
        <div className="bg-white p-8 rounded-3xl border border-[#E8DDD6] shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EBF2EA] text-[#6E856C] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-serif font-bold text-[#3A3A3A]">
            Fitur Kustomisasi Photo Strip Sedang Dinonaktifkan
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
            Silakan hubungi Admin Hamasa.Pict atau lihat katalog paket foto kami.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-fade-in">
      {/* Editorial Header (No eyebrow pill, semantic h1) */}
      <div className="text-left max-w-3xl space-y-2 border-b border-[#E5D9D1] pb-5">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#2A2A2A]">
          {stripConfig.title || 'Kustomisasi Grid & Bingkai Hamasa.Pict'}
        </h1>
        <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
          {stripConfig.subtitle || 'Pilih tata letak format 3R/4R, tentukan tema warna bingkai Hamasa.Pict, atur posisi foto, lalu unduh hasil PNG siap cetak.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Controls Panel */}
        <div className="lg:col-span-6 bg-white p-4 sm:p-6 rounded-2xl border border-[#E5D9D1] space-y-5">
          {/* 1. Upload & Manage Photos */}
          <div className="space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <label htmlFor="strip-multi-upload" className="text-xs font-sans font-bold text-[#2A2A2A] flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#465B45]" aria-hidden="true" />
                <span>1. Unggah &amp; Kelola Foto ({currentGridDef.photoCount} Slot)</span>
              </label>
              <button
                type="button"
                onClick={handleResetPhotos}
                className="min-h-[36px] px-2.5 rounded-lg text-xs text-[#465B45] hover:bg-[#F2E9E4] font-semibold flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Contoh</span>
              </button>
            </div>

            <input
              id="strip-multi-upload"
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              multiple
              className="hidden"
            />

            <input
              type="file"
              ref={singleReplaceInputRef}
              onChange={handleSingleReplace}
              accept="image/*"
              aria-label="Ganti foto slot terpilih"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl border-2 border-dashed border-[#A9BCA7] hover:border-[#465B45] bg-[#FDFBF7] hover:bg-[#F2E9E4] text-[#2A2A2A] font-sans font-bold text-xs transition-colors flex items-center justify-center gap-2 motion-press"
            >
              <Upload className="w-4 h-4 text-[#465B45]" aria-hidden="true" />
              <span>Unggah Foto dari Galeri HP atau Laptop</span>
            </button>

            {stripConfig.instructionText && (
              <div className="bg-[#FAF6F2] border border-[#E5D9D1] p-3 rounded-xl text-xs text-[#3A3A3A] leading-relaxed">
                <strong>Petunjuk Posisi:</strong> {stripConfig.instructionText}
              </div>
            )}

            {/* Photo Thumbnails List */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-sans font-bold text-[#57534E]">
                Kelola {currentGridDef.photoCount} slot foto terpasang:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {userPhotos.slice(0, currentGridDef.photoCount).map((img, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl border border-[#E5D9D1] bg-[#FDFBF7] flex items-center gap-3 hover:border-[#465B45] transition-colors">
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#F2E9E4] shrink-0 border border-[#E5D9D1]">
                      <img src={img} alt={`Foto slot ${idx + 1}`} width={56} height={56} className="w-full h-full object-cover" />
                      <div className="absolute top-1 left-1 bg-[#2A2A2A] text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                        {idx + 1}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                      {stripConfig.enableCrop !== false && (
                        <button
                          type="button"
                          onClick={() => handleOpenCropModal(idx)}
                          className="w-full min-h-[36px] py-1 px-2 bg-[#465B45] hover:bg-[#3B4E3A] text-white font-sans font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 motion-press"
                        >
                          <Crop className="w-3.5 h-3.5 text-[#EDF3EC]" aria-hidden="true" />
                          <span>Atur Crop</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => triggerSingleReplace(idx)}
                        className="w-full min-h-[36px] py-1 px-2 bg-white hover:bg-[#F2E9E4] border border-[#E5D9D1] text-[#2A2A2A] font-sans font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 motion-press"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#57534E]" aria-hidden="true" />
                        <span>Ganti Foto</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 2. PILIH TATA LETAK GRID */}
          <div className="space-y-3 pt-3 border-t border-[#E8DDD6]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#3A3A3A] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#6E856C]" />
                2. Pilihan Tata Letak Grid:
              </label>
              <span className="text-[10.5px] bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] px-2 py-0.5 rounded-full font-bold">
                {currentGridDef.sizeLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableGrids.map((g) => {
                const isSelected = selectedGrid === g.id;

                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      triggerShutter();
                      setSelectedGrid(g.id);
                    }}
                    className={`min-h-[58px] p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between active:scale-98 ${
                      isSelected
                        ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-md ring-2 ring-[#A9BCA7]'
                        : 'bg-[#FDFBF7] border-[#E8DDD6] text-[#3A3A3A] hover:bg-[#F2E9E4] hover:border-[#3A3A3A]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-extrabold text-xs">{g.name}</span>
                      <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-md ${
                        isSelected ? 'bg-[#A9BCA7] text-[#2A2A2A]' : 'bg-[#E8DDD6] text-stone-700'
                      }`}>
                        {g.shortLabel}
                      </span>
                    </div>
                    <p className={`text-[10px] truncate mt-1 ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                      {g.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. PILIH TEMA / WARNA BINGKAI */}
          <div className="space-y-3 pt-3 border-t border-[#E8DDD6]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#3A3A3A] flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[#6E856C]" />
                3. Pilih Tema / Warna Bingkai:
              </label>
              <span className="text-[10.5px] bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] px-2 py-0.5 rounded-full font-bold">
                Tema {selectedTheme}: {currentThemeDef.name}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableThemes.map((theme) => {
                const isSelected = selectedTheme === theme.id;

                return (
                  <button
                    key={theme.id}
                    onClick={() => {
                      triggerShutter();
                      setSelectedTheme(theme.id);
                    }}
                    className={`min-h-[46px] p-2.5 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all active:scale-98 ${
                      isSelected
                        ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-md ring-2 ring-[#A9BCA7]'
                        : 'bg-white border-[#E8DDD6] text-[#3A3A3A] hover:bg-[#FDFBF7] hover:border-[#3A3A3A]'
                    }`}
                  >
                    <div 
                      className="w-7 h-7 rounded-xl border flex items-center justify-center font-black text-xs shrink-0 shadow-2xs"
                      style={{ backgroundColor: theme.previewBg, color: theme.previewTextColor, borderColor: theme.borderColor }}
                    >
                      {theme.badge}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-xs truncate leading-tight">{theme.name}</div>
                      <div className={`text-[9.5px] truncate mt-0.5 ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {theme.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. EFEK WARNA FOTO & STIKER */}
          {(stripConfig.enableFilters !== false || stripConfig.enableStickers !== false) && (
            <div className="space-y-3 pt-3 border-t border-[#E8DDD6]">
              <label htmlFor="strip-filter-select" className="text-xs font-extrabold uppercase tracking-wider text-[#3A3A3A] flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-[#465B45]" aria-hidden="true" />
                4. Efek Warna Foto & Stiker:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {stripConfig.enableFilters !== false && (
                  <select
                    id="strip-filter-select"
                    value={activeFilter}
                    onChange={(e) => {
                      triggerShutter();
                      setActiveFilter(e.target.value);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 bg-[#FDFBF7] border border-[#E8DDD6] rounded-xl text-xs font-extrabold text-[#3A3A3A] cursor-pointer"
                  >
                    <option value="none">Normal Color (Natural)</option>
                    <option value="vivid">Vivid Contrast (Tajam)</option>
                    <option value="sepia">Warm Sepia (Klasik Hangat)</option>
                    <option value="vintage">Vintage Film (Retro Mood)</option>
                    <option value="grayscale">B&W Dramatic (Hitam Putih)</option>
                  </select>
                )}

                {stripConfig.enableStickers !== false && (
                  <div className="flex items-center gap-1 bg-[#FDFBF7] border border-[#E8DDD6] p-1.5 rounded-xl justify-around text-lg min-h-[44px] flex-wrap">
                    {(stripConfig.stickers || ['', '💖', '⭐', '✨', '🎀', '🌸', '🍀', '🔥']).map((s: string, idx: number) => (
                      <button
                        type="button"
                        key={(s || 'none') + idx}
                        aria-label={s ? `Pilih stiker ${s}` : 'Tanpa stiker'}
                        onClick={() => {
                          triggerShutter();
                          setSelectedSticker(s);
                        }}
                        className={`min-w-[34px] min-h-[34px] p-0.5 rounded-lg transition-transform cursor-pointer flex items-center justify-center text-sm sm:text-base ${
                          selectedSticker === s ? 'bg-[#3A3A3A] text-white scale-105 shadow-xs' : 'hover:scale-105'
                        }`}
                      >
                        {s || 'Off'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tester Efek Suara Shutter & Quick Download */}
          {stripConfig.enableShutterSound !== false && (
            <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
              <button
                type="button"
                onClick={() => triggerShutter()}
                className="flex items-center gap-1.5 min-h-[44px] text-xs text-[#465B45] hover:text-[#3A3A3A] font-bold cursor-pointer py-1"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Tes Efek Suara Shutter Kamera</span>
              </button>
            </div>
          )}

          {/* Export PNG Action Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownloadPNG}
              disabled={isDownloading}
              className="w-full min-h-[48px] bg-[#465B45] hover:bg-[#3B4E3A] text-white font-extrabold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer motion-press"
            >
              <Download className="w-4 h-4 text-[#EBF2EA]" aria-hidden="true" />
              <span>{isDownloading ? 'Mengekspor Foto Lab...' : `Download Hasil ${currentGridDef.name} (PNG)`}</span>
            </button>
          </div>
        </div>

        {/* Right Live Preview Panel */}
        <div className="lg:col-span-6 bg-[#2A2A2A] p-4 sm:p-8 rounded-2xl border border-[#3A3A3A] text-white flex flex-col items-center justify-center min-h-[520px] shadow-xl sticky top-24">
          <div className="text-xs text-[#F2E9E4]/85 font-semibold mb-3 flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#A9BCA7] fill-[#A9BCA7]" aria-hidden="true" />
            <span>Pratinjau Hasil Kustom ({currentGridDef.name} - Tema {selectedTheme})</span>
          </div>

          {/* Interactive Composite Frame Container */}
          <div 
            className="relative rounded-2xl shadow-2xl overflow-hidden bg-white max-w-[320px] sm:max-w-[360px] w-full border border-stone-700 select-none group"
            style={{ aspectRatio: currentGridDef.aspectRatio }}
          >
            {/* 1. Underlying User Photo Slots */}
            {currentGridDef.slots.map((slot, idx) => {
              let photoIdx = idx;
              if (currentGridDef.id === 'grid-3-4r' && idx >= 3) {
                photoIdx = idx % 3;
              }
              const photoSrc = userPhotos[photoIdx % userPhotos.length];

              const leftPct = (slot.x / currentGridDef.canvasWidth) * 100;
              const topPct = (slot.y / currentGridDef.canvasHeight) * 100;
              const widthPct = (slot.width / currentGridDef.canvasWidth) * 100;
              const heightPct = (slot.height / currentGridDef.canvasHeight) * 100;

              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                    overflow: 'hidden'
                  }}
                  className="bg-stone-200 z-0 group/slot"
                >
                  <img
                    src={photoSrc}
                    alt={`Foto slot ${idx + 1}`}
                    width={400}
                    height={400}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover/slot:scale-105 ${
                      activeFilter === 'grayscale' ? 'grayscale' :
                      activeFilter === 'sepia' ? 'sepia' :
                      activeFilter === 'vintage' ? 'sepia-50 contrast-110' :
                      activeFilter === 'vivid' ? 'saturate-150 contrast-110' : ''
                    }`}
                  />

                  {/* Quick crop hover button */}
                  {stripConfig.enableCrop !== false && (
                    <button
                      type="button"
                      onClick={() => handleOpenCropModal(photoIdx)}
                      className="absolute bottom-1.5 right-1.5 bg-[#2A2A2A]/90 hover:bg-[#1A1A1A] text-white font-extrabold text-[10px] px-2.5 py-1 rounded-md shadow-md opacity-90 sm:opacity-0 sm:group-hover/slot:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center gap-1 cursor-pointer z-20"
                    >
                      <Crop className="w-3 h-3 text-[#A9BCA7]" aria-hidden="true" />
                      <span>Crop</span>
                    </button>
                  )}

                  {/* Optional Sticker Overlay */}
                  {selectedSticker && (
                    <div className="absolute top-1.5 right-1.5 text-sm sm:text-base drop-shadow-md z-10 pointer-events-none">
                      {selectedSticker}
                    </div>
                  )}
                </div>
              );
            })}

            {/* 2. Official Hamasa.Pict Frame Overlay PNG (Crisp & Pixel-Perfect) */}
            <img
              src={overlayImageUrl}
              alt="Bingkai resmi Hamasa.Pict"
              width={600}
              height={900}
              className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
            />
          </div>

          {/* Download Success Banner */}
          {downloadSuccess && (
            <div className="w-full max-w-sm mt-4 bg-[#1F331E] border border-[#A9BCA7]/60 text-[#EDF3EC] p-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shadow-lg animate-fade-in">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#A9BCA7] shrink-0" aria-hidden="true" />
                <span>Foto Grid berhasil diunduh (kualitas 300 DPI)!</span>
              </div>
              {downloadedImageUrl && (
                <a
                  href={downloadedImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#465B45] hover:bg-[#3B4E3A] text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg shrink-0"
                >
                  Buka
                </a>
              )}
            </div>
          )}

          <div className="w-full max-w-xs mt-4">
            <button
              type="button"
              onClick={handleDownloadPNG}
              disabled={isDownloading}
              className="w-full min-h-[46px] bg-[#465B45] hover:bg-[#3B4E3A] text-white font-sans font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 motion-press"
            >
              <Download className="w-4 h-4 text-[#EDF3EC]" aria-hidden="true" />
              <span>{isDownloading ? 'Mengekspor PNG...' : 'Unduh Hasil PNG'}</span>
            </button>
          </div>

          {stripConfig.footerNote && (
            <p className="text-xs text-[#F2E9E4]/80 mt-3 text-center max-w-sm leading-relaxed px-2">
              {stripConfig.footerNote}
            </p>
          )}
        </div>
      </div>

      {/* FULL PHOTO VISIBLE MANUAL CROP MODAL */}
      {cropIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-modal-backdrop"
          onClick={() => setCropIndex(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Atur crop foto ${cropIndex + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#2A2A2A] text-white rounded-2xl max-w-2xl w-full border border-[#3A3A3A] shadow-2xl overflow-hidden flex flex-col my-auto max-h-[96vh] animate-modal-panel"
          >
            {/* Modal Header */}
            <div className="p-3.5 sm:p-5 bg-[#1F1F1F] border-b border-[#3A3A3A] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Crop className="w-5 h-5 text-[#A9BCA7]" aria-hidden="true" />
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">Crop & Posisi Foto #{cropIndex + 1}</h3>
                  {imgDimensions && (
                    <p className="text-[11px] text-stone-300 font-mono">
                      Resolusi Asli: {imgDimensions.w} x {imgDimensions.h} px
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup editor crop"
                onClick={() => setCropIndex(null)}
                className="w-11 h-11 rounded-full bg-[#3A3A3A] text-stone-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewport Modes Bar */}
            <div className="bg-[#1F1F1F]/80 px-3 py-2 border-b border-[#3A3A3A] flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2 shrink-0">
              <span className="text-stone-300 font-semibold text-xs">Mode Tampilan Foto:</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setFitMode('contain'); setCropZoom(1); setCropPanX(0); setCropPanY(0); }}
                  className={`min-h-[44px] px-3 py-1 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    fitMode === 'contain' ? 'bg-[#465B45] text-white shadow-xs' : 'bg-[#3A3A3A] text-stone-200 hover:bg-[#4A4A4A]'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                  <span>Foto Utuh (Contain)</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setFitMode('cover'); setCropZoom(1); setCropPanX(0); setCropPanY(0); }}
                  className={`min-h-[44px] px-3 py-1 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    fitMode === 'cover' ? 'bg-[#465B45] text-white shadow-xs' : 'bg-[#3A3A3A] text-stone-200 hover:bg-[#4A4A4A]'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                  <span>Penuh Frame (Cover)</span>
                </button>
              </div>
            </div>

            {/* Canvas Interactive Viewport */}
            <div className="p-3 sm:p-5 flex flex-col items-center justify-center bg-[#181818] relative overflow-hidden flex-1 min-h-[260px]">
              <div className="text-[11px] text-[#EBF2EA] mb-2 flex items-center gap-1.5 font-bold bg-[#2A2A2A] px-3 py-1 rounded-full border border-[#A9BCA7]/40 shadow-md">
                <Move className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                <span>Geser (Drag) foto untuk atur fokus wajah</span>
              </div>

              {/* Crop Frame Box */}
              <div 
                className="relative overflow-hidden rounded-2xl border-4 border-[#465B45] shadow-2xl cursor-grab active:cursor-grabbing bg-stone-950 flex items-center justify-center touch-none my-auto"
                onMouseDown={(e) => handleStartDrag(e.clientX, e.clientY)}
                onMouseMove={(e) => handleMoveDrag(e.clientX, e.clientY)}
                onMouseUp={handleEndDrag}
                onMouseLeave={handleEndDrag}
                onTouchStart={(e) => {
                  if (e.touches.length > 0) handleStartDrag(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchMove={(e) => {
                  if (e.touches.length > 0) handleMoveDrag(e.touches[0].clientX, e.touches[0].clientY);
                }}
                onTouchEnd={handleEndDrag}
                style={{ 
                  width: '100%', 
                  maxWidth: '340px', 
                  aspectRatio: selectedGrid === 'grid-1-3r' ? '7/10' : selectedGrid === 'grid-4-3r' ? '4/5' : '1/1' 
                }}
              >
                <canvas
                  ref={cropCanvasRef}
                  className="w-full h-full object-contain pointer-events-none"
                />

                {/* Grid Overlay Guide Lines */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none border border-white/10 opacity-40">
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                  <div className="border border-white/15"></div>
                </div>
              </div>
            </div>

            {/* Crop Controls Sliders */}
            <div className="p-3 sm:p-5 space-y-3 border-t border-[#3A3A3A] text-xs shrink-0 bg-[#2A2A2A]">
              {/* Zoom Slider */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-stone-300 text-[11px]">
                  <span className="flex items-center gap-1"><ZoomIn className="w-3.5 h-3.5 text-[#A9BCA7]" /> Zoom Scale:</span>
                  <span className="text-[#A9BCA7] font-extrabold">{Math.round(cropZoom * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCropZoom(prev => Math.max(0.3, prev - 0.1))}
                    className="w-9 h-9 rounded-xl bg-[#3A3A3A] hover:bg-[#4A4A4A] text-stone-200 flex items-center justify-center cursor-pointer active:scale-95"
                    title="Perkecil Zoom"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min="0.3"
                    max="3.0"
                    step="0.05"
                    value={cropZoom}
                    onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                    className="flex-1 h-3 accent-[#6E856C] cursor-pointer"
                  />
                  <button
                    onClick={() => setCropZoom(prev => Math.min(3.0, prev + 0.1))}
                    className="w-9 h-9 rounded-xl bg-[#3A3A3A] hover:bg-[#4A4A4A] text-stone-200 flex items-center justify-center cursor-pointer active:scale-95"
                    title="Perbesar Zoom"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Sliders Posisi X & Y */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-stone-300 text-[10px]">
                    <span className="flex items-center gap-1"><ArrowLeftRight className="w-3 h-3 text-[#A9BCA7]" /> Posisi Kiri-Kanan (X):</span>
                    <span>{Math.round(cropPanX)} px</span>
                  </div>
                  <input
                    type="range"
                    min="-400"
                    max="400"
                    step="1"
                    value={cropPanX}
                    onChange={(e) => setCropPanX(parseFloat(e.target.value))}
                    className="w-full h-3 accent-[#6E856C] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-stone-300 text-[10px]">
                    <span className="flex items-center gap-1"><ArrowUpDown className="w-3 h-3 text-[#A9BCA7]" /> Posisi Atas-Bawah (Y):</span>
                    <span>{Math.round(cropPanY)} px</span>
                  </div>
                  <input
                    type="range"
                    min="-400"
                    max="400"
                    step="1"
                    value={cropPanY}
                    onChange={(e) => setCropPanY(parseFloat(e.target.value))}
                    className="w-full h-3 accent-[#6E856C] cursor-pointer"
                  />
                </div>
              </div>

              {/* Rotation & Quick Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#3A3A3A] flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCropRotation(prev => (prev + 90) % 360)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#3A3A3A] hover:bg-[#4A4A4A] text-stone-200 font-bold flex items-center gap-1.5 cursor-pointer text-[11px] active:scale-95"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#A9BCA7]" />
                    <span>Putar 90°</span>
                  </button>

                  <button
                    onClick={() => {
                      setFitMode('contain');
                      setCropZoom(1);
                      setCropPanX(0);
                      setCropPanY(0);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#3A3A3A] text-[#A9BCA7] border border-[#5A5A5A] font-bold flex items-center gap-1 cursor-pointer text-[11px] active:scale-95"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#A9BCA7]" />
                    <span>Foto Utuh</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setCropZoom(1);
                    setCropPanX(0);
                    setCropPanY(0);
                    setCropRotation(0);
                    setFitMode('cover');
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#3A3A3A] hover:bg-[#4A4A4A] text-stone-400 hover:text-stone-200 font-semibold flex items-center gap-1 cursor-pointer text-[11px] active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-3.5 sm:p-5 bg-[#1F1F1F] border-t border-[#3A3A3A] flex items-center justify-end gap-2 shrink-0">
              <button
                onClick={() => setCropIndex(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl font-bold text-stone-400 hover:text-white cursor-pointer text-xs"
              >
                Batal
              </button>
              <button
                onClick={handleSaveCrop}
                className="min-h-[42px] px-5 py-2.5 rounded-xl font-extrabold bg-[#6E856C] hover:bg-[#5C725A] text-white shadow-md flex items-center gap-2 cursor-pointer active:scale-95 transition-all text-xs"
              >
                <Check className="w-4 h-4" />
                <span>Simpan Hasil Posisi & Crop</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
