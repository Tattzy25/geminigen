export interface WorkerImageOutput {
  id: string;
  url: string;
  caption?: string;
  width?: number;
  height?: number;
  format?: string;
  size_bytes?: number;
}

export interface WorkerResponse {
  status: 'success' | 'error' | 'queued' | string;
  request_id?: string;
  execution_time_ms?: number;
  worker_info?: {
    name?: string;
    version?: string;
    region?: string;
    status?: string;
  };
  prompt?: string;
  images: WorkerImageOutput[];
  metadata?: Record<string, any>;
  error?: string;
  is_demo_fallback?: boolean;
  fallback_reason?: string;
}

export interface WorkerPayload {
  customer_id: string;
  source_id: string;
  prompt: string;
  negative_prompt?: string;
  output: number; // integer number e.g. 1, 2, 3, 4
  upload_1?: string; // converted hosted image URL string (e.g. https://convert.tattty.com/images/...)
  upload_2?: string; // converted hosted image URL string (e.g. https://convert.tattty.com/images/...)
  image_url_1?: string; // text string
  image_url_2?: string; // text string
  image_url_3?: string; // text string
  image_url_4?: string; // text string
  image?: string | null; // Base64 or URL
  source_image?: string | null;
  mode?: 'edit' | 'generate';
  num_outputs?: number;
  quality?: 'standard' | 'high' | 'ultra';
  custom_params?: Record<string, any>;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  prompt: string;
  inputImage?: string | null;
  response: WorkerResponse;
  workerUrl: string;
  executionTimeMs: number;
}

export interface ThemeConfig {
  mode: 'monochrome' | 'dark' | 'light' | 'oled' | 'cyber';
  primaryColor: string; // Hex color
  accentColor: string; // Hex color
  borderColor: string; // Hex color
  bgOpacity: number; // 0 to 1
  blurStrength: number; // px
  borderRadius: number; // px
  fontFamily: 'sans' | 'display' | 'mono' | 'serif' | 'syne';
  baseFontSize: number; // px
  headingScale: number; // multiplier
  buttonPadding: 'compact' | 'normal' | 'spacious' | 'touch';
  borderWidth: number; // px
  glowIntensity: number; // 0 to 1
  shadowStyle: 'none' | 'crisp-2d' | 'brutalist' | 'soft-glow';
  motionSpeed: 'snappy' | 'smooth' | 'springy';

  // Background Image Customization Tools
  backgroundImage: string | null; // Data URL, uploaded image, or image link
  bgImageOpacity: number; // 0 to 1
  bgImageBlur: number; // px
  bgImageOverlay: 'none' | 'dark-vignette' | 'white-mist' | 'grid-mesh' | 'noise';
  bgImageSize: 'cover' | 'contain' | 'tile' | 'center';
}

export interface WorkerConfig {
  url: string;
  customerId: string;
  sourceId: string;
  negativePrompt: string;
  authHeader: string;
  timeoutMs: number;
  customHeaders: Record<string, string>;
  mode: 'proxy' | 'direct';
}
