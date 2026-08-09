export async function convertFileToTatttyUrl(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/convert-image', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || 'Failed to convert file');
  }

  const data = await response.json();
  return data.url || data.image_url || data.link || data.src || '';
}

export async function convertImageToTatttyUrl(imageDataUrlOrUrl: string): Promise<string> {
  if (!imageDataUrlOrUrl) return '';
  // If already a convert.tattty.com URL, return as is
  if (
    imageDataUrlOrUrl.startsWith('https://convert.tattty.com') ||
    imageDataUrlOrUrl.startsWith('http://convert.tattty.com')
  ) {
    return imageDataUrlOrUrl;
  }

  try {
    const res = await fetch('/api/convert-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image: imageDataUrlOrUrl }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.url) {
        return data.url;
      }
    } else {
      console.error('Convert API error response:', res.status);
    }
  } catch (err) {
    console.error('Failed to convert image via convert.tattty.com:', err);
  }

  return imageDataUrlOrUrl;
}
