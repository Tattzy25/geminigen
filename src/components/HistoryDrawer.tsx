import React, { useState, useEffect } from 'react';
import { Sparkles, X, Trash2, Download, RefreshCw, Search, Loader2 } from 'lucide-react';
import { HistoryItem } from '../types';

interface UpstashDocItem {
  id: string;
  url: string;
  style?: string;
}

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelectHistory: (item: HistoryItem) => void;
  onClearHistory: () => void;
  customerId?: string;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onSelectHistory,
  onClearHistory,
  customerId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [upstashResults, setUpstashResults] = useState<UpstashDocItem[]>([]);
  const [isSearchingUpstash, setIsSearchingUpstash] = useState(false);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setUpstashResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingUpstash(true);
      try {
        const res = await fetch('/api/upstash-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: searchQuery }),
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.data)) {
            setUpstashResults(json.data);
          }
        }
      } catch (e) {
        console.error('Upstash search error:', e);
      } finally {
        setIsSearchingUpstash(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!isOpen) return null;

  const handleDownload = (imgUrl: string, promptText: string) => {
    const filename = `my_ink_${promptText ? promptText.slice(0, 20).replace(/[^a-z0-9]/gi, '_') : 'image'}.png`;

    if (imgUrl.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = imgUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    const downloadApiUrl = `/api/download-image?url=${encodeURIComponent(imgUrl)}&filename=${encodeURIComponent(filename)}`;
    const a = document.createElement('a');
    a.href = downloadApiUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredHistory = history.filter((item) =>
    searchQuery
      ? item.prompt.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      <div className="bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-black dark:text-white leading-tight flex items-center gap-2">
                My Ink
                {customerId && (
                  <span className="text-[11px] font-mono font-normal px-2 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                    CID: {customerId}
                  </span>
                )}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Customer gallery & saved generations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
              title="Close My Ink Gallery"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Gallery & Upstash Search Bar */}
        <div className="px-4 pt-3 pb-2 border-b border-neutral-100 dark:border-neutral-900 bg-white dark:bg-neutral-950">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer gallery & Upstash index (78552369825)..."
              className="w-full pl-9 pr-16 py-1.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-black dark:text-white focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white transition-all"
            />
            <div className="absolute right-3 top-2 flex items-center gap-2">
              {isSearchingUpstash && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400" />
              )}
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-neutral-400 hover:text-black dark:hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Upstash Search Results Section if Any */}
          {upstashResults.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-black dark:text-white" />
                  Upstash Index Results ({upstashResults.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {upstashResults.map((item) => (
                  <div
                    key={`upstash_${item.id}`}
                    className="group bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:shadow-md"
                  >
                    <div className="relative aspect-square w-full bg-black overflow-hidden flex items-center justify-center">
                      <img referrerPolicy="no-referrer"
                        src={item.url}
                        alt={`Upstash Result ${item.id}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between border-t border-neutral-200 dark:border-neutral-800">
                      <span className="text-[11px] font-mono text-neutral-500 truncate">
                        ID: {item.id} {item.style ? `(${item.style})` : ''}
                      </span>
                      <button
                        onClick={() => handleDownload(item.url, `upstash_${item.id}`)}
                        className="p-1.5 rounded-lg bg-white dark:bg-neutral-800 text-black dark:text-white border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
                        title="Download Image"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {history.length === 0 && upstashResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center min-h-[300px] text-neutral-400 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-neutral-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-neutral-700 dark:text-neutral-300">
                  No Ink Creations Saved
                </h3>
                <p className="text-xs text-neutral-500 mt-1 max-w-xs mx-auto">
                  Generations for customer {customerId || 'account'} will automatically save here. Type above to search the Upstash index!
                </p>
              </div>
            </div>
          ) : filteredHistory.length === 0 && upstashResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center min-h-[200px] text-neutral-400 space-y-2">
              <p className="text-xs font-medium">No creations match "{searchQuery}"</p>
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-black dark:text-white underline cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredHistory.map((item) => {
                const firstImg = item.response.images && item.response.images[0]?.url;
                return (
                  <div
                    key={item.id}
                    className="group bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-black dark:hover:border-white rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:shadow-md"
                  >
                    {/* Image Preview Container */}
                    <div className="relative aspect-square w-full bg-black overflow-hidden flex items-center justify-center">
                      {firstImg ? (
                        <img referrerPolicy="no-referrer"
                          src={firstImg}
                          alt={item.prompt}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="text-xs text-neutral-500">No Image Output</div>
                      )}
                    </div>

                    {/* Meta & Prompt Info */}
                    <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                        {item.prompt}
                      </p>

                      {/* Actions Bar */}
                      <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <button
                          onClick={() => {
                            onSelectHistory(item);
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-black text-white dark:bg-white dark:text-black font-bold text-xs flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Load Result</span>
                        </button>

                        {firstImg && (
                          <button
                            onClick={() => handleDownload(firstImg, item.prompt)}
                            className="p-1.5 rounded-lg bg-white dark:bg-neutral-800 text-black dark:text-white border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
                            title="Download Image"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Bar */}
        {history.length > 0 && (
          <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 flex items-center justify-between">
            <button
              onClick={onClearHistory}
              className="text-xs text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear My Ink</span>
            </button>
            <span className="text-xs font-mono text-neutral-500">
              Total Saved: {history.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

