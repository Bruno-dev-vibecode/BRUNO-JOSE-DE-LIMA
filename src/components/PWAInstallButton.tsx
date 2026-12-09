import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'primary' | 'subtle' }> = ({
  variant = 'subtle',
}) => {
  const { isInstallable, isInstalled, isIOS, isIOSInAppBrowser, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A47] transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={baseClass}>
        <Download className="w-4 h-4 shrink-0" />
        Instalar App
      </button>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setShowGuide(true)} className={baseClass}>
        <Smartphone className="w-4 h-4 shrink-0" />
        {isIOS ? 'Instalar no iPhone' : 'Instalar no Celular'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center -mt-2 mb-3">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-guide-title" className="font-display text-lg font-bold text-slate-900">
                  {isIOS ? 'Instalar Efetiva Já no iPhone' : 'Instalar Efetiva Já no celular'}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Use em tela cheia na Tela de Início com acesso rápido e modo offline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5 text-sm text-slate-700">
              {isIOS ? (
                <>
                  {isIOSInAppBrowser && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                      <strong>Dica importante:</strong> se você abriu este link pelo WhatsApp ou
                      Instagram, toque primeiro no ícone do <strong>Safari</strong> (bússola no
                      canto inferior) para liberar a instalação no iPhone.
                    </p>
                  )}

                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F4C5C] flex items-center justify-center shrink-0 mt-0.5">
                      <Share className="w-4 h-4" />
                    </span>
                    <p className="leading-relaxed">
                      <strong>1.</strong> No <strong>Safari</strong>, toque no botão{' '}
                      <strong>Compartilhar</strong> (quadrado com seta para cima na barra inferior).
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F4C5C] flex items-center justify-center shrink-0 mt-0.5">
                      <PlusSquare className="w-4 h-4" />
                    </span>
                    <p className="leading-relaxed">
                      <strong>2.</strong> Role a lista para baixo e toque em{' '}
                      <strong>Adicionar à Tela de Início</strong>.
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 font-mono text-xs font-semibold text-[#0F4C5C] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <p className="leading-relaxed">
                      <strong>3.</strong> Toque em <strong>Adicionar</strong> no canto superior
                      direito. O ícone do <strong>Efetiva Já</strong> aparecerá na tela do seu
                      iPhone como um aplicativo.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    <strong>No iPhone (Safari):</strong> toque em <strong>Compartilhar</strong> na
                    barra inferior e selecione <strong>Adicionar à Tela de Início</strong>.
                  </p>
                  <p>
                    <strong>No Android (Chrome):</strong> toque no menu (três pontos no canto
                    superior) e selecione <strong>Instalar aplicativo</strong> ou{' '}
                    <strong>Adicionar à tela inicial</strong>.
                  </p>
                  <p>
                    <strong>No computador (Chrome/Edge):</strong> clique no ícone de instalação na
                    barra de endereços.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[46px] rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A47] transition-colors"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:right-auto z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Modo offline — você pode continuar estudando as 1.000 questões salvas em cache.</span>
    </div>
  );
};
