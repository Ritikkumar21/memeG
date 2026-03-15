import React, { useState, useEffect, useRef } from 'react';

const MemeGenerator = () => {
  const [image, setImage] = useState(null);
  const [allMemes, setAllMemes] = useState([]);
  const [topText, setTopText] = useState('TOP TEXT');
  const [bottomText, setBottomText] = useState('BOTTOM TEXT');
  const [fontSize, setFontSize] = useState(40);
  const [textColor, setTextColor] = useState('#ffffff');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [textPos, setTextPos] = useState({
    top: { x: 0.5, y: 0.15 },
    bottom: { x: 0.5, y: 0.85 }
  });
  const [stickers, setStickers] = useState([]);
  const [stickerSize, setStickerSize] = useState(80);
  const [dragging, setDragging] = useState(null);
  
  const canvasRef = useRef(null);
  
  const availableStickers = ['😂', '😎', '😭', '🔥', '💀', '🤡', '👀', '💯', '🧢', '✨'];

  useEffect(() => {
    fetch('https://api.imgflip.com/get_memes')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setAllMemes(data.data.memes);
        }
      })
      .catch(err => console.error('Error fetching memes:', err));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (image) {
      // Set canvas dimensions to image dimensions
      canvas.width = image.width;
      canvas.height = image.height;

      // Draw image
      ctx.drawImage(image, 0, 0);

      // Function to draw text
      const drawText = (text, x, y, baseline) => {
        ctx.font = `900 ${fontSize}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = baseline;
        ctx.fillStyle = textColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = Math.max(2, fontSize / 10);
        ctx.lineJoin = 'round';

        // Add padding based on font size
        const maxWidth = canvas.width - 40;

        ctx.strokeText(text.toUpperCase(), x, y, maxWidth);
        ctx.fillText(text.toUpperCase(), x, y, maxWidth);
      };

      // Draw top text
      drawText(topText, canvas.width * textPos.top.x, canvas.height * textPos.top.y, 'middle');

      // Draw bottom text
      drawText(bottomText, canvas.width * textPos.bottom.x, canvas.height * textPos.bottom.y, 'middle');

      // Draw stickers
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      stickers.forEach(sticker => {
        ctx.font = `${stickerSize}px Arial`;
        ctx.fillText(sticker.emoji, canvas.width * sticker.x, canvas.height * sticker.y);
      });
      
    } else {
      // Clear canvas if no image
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [image, topText, bottomText, fontSize, textColor, strokeColor, textPos, stickers, stickerSize]);

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX = e.clientX;
    let clientY = e.clientY;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e) => {
    if (!image) return;
    const pos = getMousePos(e);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const hitTest = (text, type) => {
      const tx = canvas.width * textPos[type].x;
      const ty = canvas.height * textPos[type].y;
      
      ctx.font = `900 ${fontSize}px Inter, sans-serif`;
      const metrics = ctx.measureText(text.toUpperCase());
      const width = metrics.width;
      const height = fontSize * 1.5; // generous height
      
      return (
        pos.x >= tx - width / 2 - 20 &&
        pos.x <= tx + width / 2 + 20 &&
        pos.y >= ty - height / 2 - 20 &&
        pos.y <= ty + height / 2 + 20
      );
    };

    // Check hit test for stickers (reverse order so top ones are clicked first)
    for (let i = stickers.length - 1; i >= 0; i--) {
      const sticker = stickers[i];
      const sx = canvas.width * sticker.x;
      const sy = canvas.height * sticker.y;
      
      ctx.font = `${stickerSize}px Arial`;
      const metrics = ctx.measureText(sticker.emoji);
      const width = metrics.width;
      const height = stickerSize;
      
      if (
        pos.x >= sx - width / 2 &&
        pos.x <= sx + width / 2 &&
        pos.y >= sy - height / 2 &&
        pos.y <= sy + height / 2
      ) {
        setDragging({ type: 'sticker', index: i });
        return;
      }
    }

    // Check hit test (Top text gets priority if overlapping)
    if (hitTest(topText, 'top')) {
      setDragging({ type: 'text', key: 'top' });
    } else if (hitTest(bottomText, 'bottom')) {
      setDragging({ type: 'text', key: 'bottom' });
    }
  };

  const handlePointerMove = (e) => {
    if (!dragging || !image) return;
    const pos = getMousePos(e);
    const canvas = canvasRef.current;
    
    if (dragging.type === 'text') {
      setTextPos(prev => ({
        ...prev,
        [dragging.key]: {
          x: pos.x / canvas.width,
          y: pos.y / canvas.height
        }
      }));
    } else if (dragging.type === 'sticker') {
      setStickers(prev => {
        const newStickers = [...prev];
        newStickers[dragging.index] = {
          ...newStickers[dragging.index],
          x: pos.x / canvas.width,
          y: pos.y / canvas.height
        };
        return newStickers;
      });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const getNewRandomMeme = () => {
    if (allMemes.length === 0) return;
    const randomIndex = Math.floor(Math.random() * allMemes.length);
    const url = allMemes[randomIndex].url;
    
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      setImage(img);
    };
    img.src = url;
  };

  const downloadMeme = () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    // Create a temporary link element
    const link = document.createElement('a');
    link.download = 'custom-meme.png';
    link.href = canvas.toDataURL('image/png');
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const addSticker = (emoji) => {
    setStickers(prev => [
      ...prev,
      {
        emoji,
        x: 0.5,
        y: 0.5
      }
    ]);
  };

  const clearStickers = () => {
    setStickers([]);
  };

  return (
    <div className="meme-generator-layout">
      {/* Canvas / Preview Section */}
      <div className="preview-section">
        {!image && (
          <p className="placeholder-text">
            Upload an image to start<br /> creating your meme!
          </p>
        )}
        <div className="canvas-container" style={{ display: image ? 'block' : 'none', position: 'relative' }}>
          <canvas 
            ref={canvasRef} 
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            style={{ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none' }}
          />
        </div>
      </div>

      {/* Controls Section */}
      <div className="controls-section">
        <div className="control-group">
          <label htmlFor="image-upload">Upload Background or Fetch</label>
          <div className="upload-buttons-container">
            <label className="file-upload-label" htmlFor="image-upload">
              Choose Image
            </label>
            <button 
              className="btn-random" 
              onClick={getNewRandomMeme}
            >
              Random Meme
            </button>
          </div>
          <input 
            type="file" 
            id="image-upload" 
            accept="image/*" 
            onChange={handleImageUpload} 
          />
        </div>

        <div className="control-group">
          <label>Top Text</label>
          <input 
            type="text" 
            value={topText} 
            onChange={(e) => setTopText(e.target.value)} 
            placeholder="Top text here" 
          />
        </div>

        <div className="control-group">
          <label>Bottom Text</label>
          <input 
            type="text" 
            value={bottomText} 
            onChange={(e) => setBottomText(e.target.value)} 
            placeholder="Bottom text here" 
          />
        </div>

        <div className="settings-row">
          <div className="control-group settings-col">
            <label>Text Size ({fontSize}px)</label>
            <input 
              type="range" 
              min="20" 
              max="120" 
              value={fontSize} 
              onChange={(e) => setFontSize(Number(e.target.value))} 
            />
          </div>
          
          <div className="control-group settings-col" style={{ flex: 0 }}>
            <label>Fill</label>
            <input 
              type="color" 
              value={textColor} 
              onChange={(e) => setTextColor(e.target.value)} 
            />
          </div>
          
          <div className="control-group settings-col" style={{ flex: 0 }}>
            <label>Outline</label>
            <input 
              type="color" 
              value={strokeColor} 
              onChange={(e) => setStrokeColor(e.target.value)} 
            />
          </div>
        </div>

        <div className="control-group" style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <label>Add Stickers</label>
            {stickers.length > 0 && (
              <button 
                onClick={clearStickers}
                style={{ background: 'none', border: 'none', color: 'var(--secondary)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
              >
                Clear All
              </button>
            )}
          </div>
          <div className="stickers-container">
            {availableStickers.map((emoji, idx) => (
              <button 
                key={idx} 
                className="sticker-btn"
                onClick={() => addSticker(emoji)}
                title="Add to Canvas"
              >
                {emoji}
              </button>
            ))}
          </div>
          
          {stickers.length > 0 && (
            <div className="control-group" style={{ marginTop: '1rem' }}>
              <label>Sticker Size ({stickerSize}px)</label>
              <input 
                type="range" 
                min="20" 
                max="200" 
                value={stickerSize} 
                onChange={(e) => setStickerSize(Number(e.target.value))} 
              />
            </div>
          )}
        </div>

        <button 
          className="btn-download" 
          onClick={downloadMeme}
          disabled={!image}
        >
          {image ? 'Download Meme' : 'Awaiting Image...'}
        </button>
      </div>
    </div>
  );
};

export default MemeGenerator;
