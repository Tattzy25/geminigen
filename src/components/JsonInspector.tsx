import React, { useState } from 'react';
import { Terminal, Copy, Check, X, Code, Send, Inbox, ShieldCheck } from 'lucide-react';
import { WorkerPayload, WorkerResponse } from '../types';

interface JsonInspectorProps {
  lastPayload: WorkerPayload | null;
  lastResponse: WorkerResponse | null;
  workerUrl: string;
  onClose: () => void;
}

export const JsonInspector: React.FC<JsonInspectorProps> = ({
  lastPayload,
  lastResponse,
  workerUrl,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'request' | 'response' | 'contract'>('request');
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  const requestJsonString = JSON.stringify(
    {
      targetUrl: workerUrl,
      payload: lastPayload || {
        customer_id: '781293401',
        source_id: 'Edit_100',
        prompt: 'a futuristic city at sunset',
        negative_prompt: 'blurry, low quality, disoriented, extra human body parts',
        output: 1,
        upload_1: 'https://convert.tattty.com/images/98b10e2017394e05.png',
        upload_2: 'https://convert.tattty.com/images/a1b2c3d4e5f60718.png',
      },
    },
    null,
    2
  );

  const responseJsonString = JSON.stringify(
    lastResponse || {
      status: 'success',
      request_id: 'wrk_demo_sample',
      execution_time_ms: 1200,
      images: [
        {
          id: 'img_1',
          url: 'https://images.unsplash.com/...',
          caption: 'Sample output',
        },
      ],
    },
    null,
    2
  );

  const contractJsonString = JSON.stringify(
    {
      expected_request_format: {
        customer_id: 'string (Shopify customer ID)',
        source_id: 'string (e.g. Edit_100)',
        prompt: 'string (required)',
        negative_prompt: 'string (optional)',
        output: 'integer number (e.g. 1, 2, 3, 4)',
        upload_1: 'string text URL (e.g. https://convert.tattty.com/images/...)',
        upload_2: 'string text URL (e.g. https://convert.tattty.com/images/...)',
        image_url_1: 'string text URL (optional backup)',
        image_url_2: 'string text URL (optional backup)',
      },
      expected_response_format: {
        status: 'success | error',
        request_id: 'string (optional)',
        execution_time_ms: 'number in ms',
        images: [
          {
            id: 'string',
            url: 'string (valid image URL or base64)',
            caption: 'string (optional)',
            width: 'number',
            height: 'number',
          },
        ],
      },
    },
    null,
    2
  );

  const copyTabContent = (text: string, tabName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTab(tabName);
    setTimeout(() => setCopiedTab(null), 2000);
  };

  const getActiveText = () => {
    if (activeTab === 'request') return requestJsonString;
    if (activeTab === 'response') return responseJsonString;
    return contractJsonString;
  };

  return (
    <div className="glass-panel p-4 space-y-3 relative border-neutral-300 dark:border-neutral-800">
      <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-black dark:text-white" />
          <h3 className="font-bold text-sm text-black dark:text-white">
            Raw JSON Worker Inspector
          </h3>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
            {workerUrl || 'Demo Worker'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => copyTabContent(getActiveText(), activeTab)}
            className="theme-btn-secondary text-xs"
          >
            {copiedTab === activeTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-black dark:text-white" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy JSON</span>
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="p-1 text-neutral-500 hover:text-black dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2">
        <button
          onClick={() => setActiveTab('request')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium cursor-pointer transition-colors ${
            activeTab === 'request'
              ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
              : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Request Payload</span>
        </button>

        <button
          onClick={() => setActiveTab('response')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium cursor-pointer transition-colors ${
            activeTab === 'response'
              ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
              : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>Response JSON</span>
        </button>

        <button
          onClick={() => setActiveTab('contract')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium cursor-pointer transition-colors ${
            activeTab === 'contract'
              ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
              : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>JSON Schema Spec</span>
        </button>
      </div>

      {/* Code Display Box */}
      <div className="bg-neutral-900 dark:bg-black p-3 rounded-xl border border-neutral-800 font-mono text-xs overflow-x-auto max-h-[300px] text-neutral-200 leading-relaxed">
        <pre>{getActiveText()}</pre>
      </div>
    </div>
  );
};
