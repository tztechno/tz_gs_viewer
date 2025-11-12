import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, MapPin } from 'lucide-react';

const GaussianSplatStreamingViewer = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [currentSegment, setCurrentSegment] = useState(0);
  const [loadedSegments, setLoadedSegments] = useState(new Set([0]));
  const [isLoading, setIsLoading] = useState(false);
  const animationRef = useRef(null);

  // 道路セグメント定義（実際のファイルパスと位置情報）
  const segments = [
    { id: 0, start: 0, end: 100, file: 'segment_0.splat', name: '交差点A' },
    { id: 1, start: 100, end: 200, file: 'segment_1.splat', name: '商店街通り' },
    { id: 2, start: 200, end: 300, file: 'segment_2.splat', name: '橋' },
    { id: 3, start: 300, end: 400, file: 'segment_3.splat', name: '交差点B' },
    { id: 4, start: 400, end: 500, file: 'segment_4.splat', name: '住宅街' },
  ];

  const PRELOAD_DISTANCE = 50; // 50m先までプリロード
  const SPEED = 20; // m/s

  // 現在位置からセグメントを判定
  const getSegmentAtPosition = (pos) => {
    return segments.find(seg => pos >= seg.start && pos < seg.end);
  };

  // ファイルの読み込みをシミュレート
  const loadSegment = async (segmentId) => {
    if (loadedSegments.has(segmentId)) return;
    
    setIsLoading(true);
    console.log(`Loading segment ${segmentId}: ${segments[segmentId].file}`);
    
    // 実際の実装では fetch を使用
    // const response = await fetch(`/splats/${segments[segmentId].file}`);
    // const buffer = await response.arrayBuffer();
    // await loadSplatToRenderer(buffer);
    
    // デモ用の遅延
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setLoadedSegments(prev => new Set([...prev, segmentId]));
    setIsLoading(false);
    console.log(`Loaded segment ${segmentId}`);
  };

  // 不要なセグメントをアンロード
  const unloadSegment = (segmentId) => {
    console.log(`Unloading segment ${segmentId}`);
    setLoadedSegments(prev => {
      const newSet = new Set(prev);
      newSet.delete(segmentId);
      return newSet;
    });
  };

  // プリロードとアンロードの管理
  useEffect(() => {
    const currentSeg = getSegmentAtPosition(currentPosition);
    if (!currentSeg) return;

    // 現在のセグメントをロード
    loadSegment(currentSeg.id);

    // 次のセグメントをプリロード
    if (currentPosition + PRELOAD_DISTANCE > currentSeg.end && currentSeg.id < segments.length - 1) {
      loadSegment(currentSeg.id + 1);
    }

    // 2つ以上前のセグメントをアンロード
    loadedSegments.forEach(segId => {
      if (segId < currentSeg.id - 1) {
        unloadSegment(segId);
      }
    });

    // セグメント変更を検出
    if (currentSeg.id !== currentSegment) {
      setCurrentSegment(currentSeg.id);
      console.log(`Switched to segment ${currentSeg.id}: ${currentSeg.name}`);
    }
  }, [currentPosition]);

  // アニメーションループ
  useEffect(() => {
    if (isPlaying) {
      const animate = () => {
        setCurrentPosition(prev => {
          const next = prev + SPEED * 0.016; // 60fps想定
          return next >= 500 ? 0 : next; // ループ
        });
        animationRef.current = requestAnimationFrame(animate);
      };
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  const handleSkip = (direction) => {
    const newSegment = Math.max(0, Math.min(segments.length - 1, currentSegment + direction));
    setCurrentPosition(segments[newSegment].start + 10);
  };

  const currentSeg = getSegmentAtPosition(currentPosition);

  return (
    <div className="w-full h-screen bg-gray-900 text-white p-4 flex flex-col">
      {/* ビューアーエリア */}
      <div className="flex-1 bg-gradient-to-b from-blue-900 to-gray-800 rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
        {/* 道路シミュレーション */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-16 h-16 mx-auto mb-4 text-blue-400" />
            <h2 className="text-2xl font-bold mb-2">{currentSeg?.name}</h2>
            <p className="text-gray-300">位置: {currentPosition.toFixed(1)}m</p>
            {isLoading && (
              <div className="mt-4 text-yellow-400 animate-pulse">
                ファイル読み込み中...
              </div>
            )}
          </div>
        </div>

        {/* 視覚的な道路表現 */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gray-700 opacity-50">
          <div className="h-1 bg-yellow-400 absolute top-1/2 left-0 right-0" 
               style={{ 
                 transform: `translateY(-50%)`,
                 animation: isPlaying ? 'road-scroll 1s linear infinite' : 'none'
               }} 
          />
        </div>
      </div>

      {/* コントロールパネル */}
      <div className="bg-gray-800 rounded-lg p-4">
        {/* 再生コントロール */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <button
            onClick={() => handleSkip(-1)}
            className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition"
            disabled={currentSegment === 0}
          >
            <SkipBack className="w-6 h-6" />
          </button>
          
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-4 bg-blue-600 hover:bg-blue-700 rounded-lg transition"
          >
            {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
          </button>
          
          <button
            onClick={() => handleSkip(1)}
            className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition"
            disabled={currentSegment === segments.length - 1}
          >
            <SkipForward className="w-6 h-6" />
          </button>
        </div>

        {/* プログレスバー */}
        <div className="mb-4">
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-100"
              style={{ width: `${(currentPosition / 500) * 100}%` }}
            />
          </div>
        </div>

        {/* セグメント情報 */}
        <div className="grid grid-cols-5 gap-2">
          {segments.map((seg) => (
            <div
              key={seg.id}
              className={`p-3 rounded text-center text-sm transition ${
                currentSegment === seg.id
                  ? 'bg-blue-600'
                  : loadedSegments.has(seg.id)
                  ? 'bg-green-900'
                  : 'bg-gray-700'
              }`}
            >
              <div className="font-bold mb-1">区間 {seg.id}</div>
              <div className="text-xs text-gray-300">{seg.name}</div>
              <div className="text-xs mt-1">
                {loadedSegments.has(seg.id) ? '✓ Loaded' : '○ Unloaded'}
              </div>
            </div>
          ))}
        </div>

        {/* 情報表示 */}
        <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div className="bg-gray-700 p-3 rounded">
            <div className="text-gray-400">現在のセグメント</div>
            <div className="text-xl font-bold">{currentSegment}</div>
          </div>
          <div className="bg-gray-700 p-3 rounded">
            <div className="text-gray-400">ロード済み</div>
            <div className="text-xl font-bold">{loadedSegments.size}</div>
          </div>
          <div className="bg-gray-700 p-3 rounded">
            <div className="text-gray-400">速度</div>
            <div className="text-xl font-bold">{SPEED} m/s</div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes road-scroll {
          0% { background-position: 0 0; }
          100% { background-position: 100px 0; }
        }
      `}</style>
    </div>
  );
};

export default GaussianSplatStreamingViewer;
