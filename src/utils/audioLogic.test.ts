import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMicrophoneError,
  computeRmsDb,
  createSeedRecordings,
  dbToNormalizedAmplitude,
  detectRuntimePlatform,
  downsamplePeaks,
  encodePcm16Wav,
  extensionFromMimeType,
  filterAndSortRecordings,
  formatFileSize,
  formatShortDuration,
  formatTimerMs,
  hasNonSilentPcm,
  sanitizeFilename,
  selectSupportedRecorderMimeType,
  synthesizeDemoAudio,
} from './audioLogic';
import { buildZipArchive, computeCrc32 } from './zipBuilder';
import {
  WHISPER_MODELS,
  buildLiveDraftTranscript,
  cleanLiveWhisperText,
  computeAggregateDownloadProgress,
  extractRecentPcmWindow,
  mergeLiveTranscriptWindow,
  parseWhisperOutputToTranscript,
  resampleTo16kMono,
} from './whisperLogic';
import { generateQtProjectFiles } from '../qt/projectFiles';
import {
  MATERIAL_THEME_SEEDS,
  generateMaterialSchemeFromHex,
  resolveMaterialScheme,
} from '../qt/themeTokens';

test('time and file size formatters produce tabular strings', () => {
  assert.equal(formatTimerMs(0), '00:00.0');
  assert.equal(formatTimerMs(65432), '01:05.4');
  assert.equal(formatShortDuration(5200), '00:05');
  assert.equal(formatShortDuration(3661000), '1:01:01');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(1048576), '1.00 MB');
});

test('runtime platform auto-detection identifies Android vs Debian accurately', () => {
  assert.equal(
    detectRuntimePlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36', 412, true),
    'android'
  );
  assert.equal(
    detectRuntimePlatform('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', 1440, false),
    'debian'
  );
  assert.equal(
    detectRuntimePlatform('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', 390, true),
    'android'
  );
});

test('RMS dB computation and peak normalization stay bounded', () => {
  const silence = new Float32Array(128);
  assert.equal(computeRmsDb(silence), -60);
  assert.equal(dbToNormalizedAmplitude(-60), 0);

  const fullScale = new Float32Array(128).fill(1);
  assert.equal(Math.round(computeRmsDb(fullScale)), 0);
  assert.equal(dbToNormalizedAmplitude(0), 1);

  const peaks = downsamplePeaks([0.2, 0.9, 0.1, 0.5, 0.8, 0.3], 3);
  assert.equal(peaks.length, 3);
  assert.equal(peaks[0], 0.9);
  assert.equal(peaks[1], 0.5);
  assert.equal(peaks[2], 0.8);
});

test('WAV encoder outputs valid RIFF PCM 16-bit header and payload length', () => {
  const synth = synthesizeDemoAudio(0.25, 16000, 1);
  const wav = encodePcm16Wav(synth.samples, 16000);
  assert.equal(wav.byteLength, 44 + synth.samples.length * 2);

  const ascii = (start: number, len: number) =>
    String.fromCharCode(...wav.slice(start, start + len));
  assert.equal(ascii(0, 4), 'RIFF');
  assert.equal(ascii(8, 4), 'WAVE');
  assert.equal(ascii(12, 4), 'fmt ');
  assert.equal(ascii(36, 4), 'data');

  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // Mono
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint16(34, true), 16);
});

test('recording filtering, sorting, and filename sanitization work accurately', () => {
  const items = createSeedRecordings();
  assert.equal(items.length, 2);

  const starred = filterAndSortRecordings(items, '', 'starred', 'newest');
  assert.equal(starred.length, 1);
  assert.equal(starred[0].id, 'seed-voice-memo-1');

  const search = filterAndSortRecordings(items, 'android', 'all', 'newest');
  assert.equal(search.length, 1);
  assert.equal(search[0].platform, 'android');

  const byName = filterAndSortRecordings(items, '', 'all', 'name');
  assert.equal(byName[0].title, 'Android Field Note');

  assert.equal(sanitizeFilename('Debian PipeWire Sound Check!', 'wav'), 'debian-pipewire-sound-check.wav');
  assert.equal(sanitizeFilename('   ', 'ogg'), 'recording.ogg');
});

test('system accent palette generator derives valid Material 3 light and dark schemes', () => {
  const light = generateMaterialSchemeFromHex('#8E44AD', false);
  const dark = generateMaterialSchemeFromHex('#8E44AD', true);

  assert.match(light.primary, /^#[0-9A-F]{6}$/);
  assert.match(light.primaryContainer, /^#[0-9A-F]{6}$/);
  assert.match(dark.primary, /^#[0-9A-F]{6}$/);
  assert.notEqual(light.surface, dark.surface);

  const resolvedSystem = resolveMaterialScheme({
    seedId: 'teal',
    isDark: false,
    followSystemTheme: true,
    systemAccentHex: '#8E44AD',
  });
  assert.equal(resolvedSystem.primary, light.primary);

  const resolvedManual = resolveMaterialScheme({
    seedId: 'teal',
    isDark: false,
    followSystemTheme: false,
    systemAccentHex: '#8E44AD',
  });
  assert.equal(resolvedManual.primary, MATERIAL_THEME_SEEDS.teal.light.primary);
});

test('Qt 6 QML project generator emits Debian, Android, and Material 3 files synced to config', () => {
  const files = generateQtProjectFiles({
    seedId: 'indigo',
    isDarkDefault: true,
    followSystemTheme: true,
    defaultFormat: 'opus',
    sampleRate: 48000,
  });

  const byPath = new Map(files.map((f) => [f.path, f]));
  assert.ok(byPath.has('CMakeLists.txt'));
  assert.ok(byPath.has('qml/Main.qml'));
  assert.ok(byPath.has('qml/MaterialTheme.qml'));
  assert.ok(byPath.has('qml/SonaIcon.qml'));
  assert.ok(byPath.has('qml/WaveformView.qml'));
  assert.ok(byPath.has('qml/RecordingsPage.qml'));
  assert.ok(byPath.has('qml/SettingsSheet.qml'));
  assert.ok(byPath.has('qml/WhisperModal.qml'));
  assert.ok(byPath.has('src/AudioRecorderBackend.cpp'));
  assert.ok(byPath.has('android/AndroidManifest.xml'));
  assert.ok(byPath.has('debian/control'));

  const cmakeLists = byPath.get('CMakeLists.txt')!.content;
  assert.ok(cmakeLists.includes('QT_QML_SINGLETON_TYPE TRUE'));
  assert.ok(cmakeLists.includes('QT_RESOURCE_ALIAS MaterialTheme.qml'));
  assert.ok(cmakeLists.includes('QT_RESOURCE_ALIAS Main.qml'));

  const themeFile = byPath.get('qml/MaterialTheme.qml')!.content;
  assert.ok(themeFile.includes('property string seedId: "indigo"'));
  assert.ok(themeFile.includes('property bool followSystemTheme: true'));
  assert.ok(themeFile.includes('property bool manualDarkMode: true'));
  assert.ok(!themeFile.includes('Application.styleHints'));
  assert.ok(!themeFile.includes('SystemPalette'));
  assert.ok(themeFile.includes('property bool systemDark: false'));
  assert.ok(themeFile.includes('property color systemAccent'));
  assert.ok(themeFile.includes('buildDynamicScheme'));
  assert.ok(themeFile.includes('activeCardSurface'));
  assert.ok(themeFile.includes('modelDisplayName'));
  assert.ok(themeFile.includes(MATERIAL_THEME_SEEDS.indigo.dark.primary));
  assert.ok(themeFile.includes(MATERIAL_THEME_SEEDS.teal.light.primary));

  const settingsSheet = byPath.get('qml/SettingsSheet.qml')!.content;
  assert.ok(settingsSheet.includes('import SonaRecorder'));
  assert.ok(settingsSheet.includes('Follow System Theme & Accent'));
  assert.ok(settingsSheet.includes('Storage Policy'));
  assert.ok(settingsSheet.includes('Deep Teal'));
  assert.ok(settingsSheet.includes('availableInputDevices'));
  assert.ok(!/ComboBox\s*\{/.test(settingsSheet));
  assert.ok(settingsSheet.includes('Whisper Model'));
  assert.ok(settingsSheet.includes('Running completely on-device. No audio or transcript data leaves your device.'));
  assert.ok(settingsSheet.includes('requestWhisperModelSwitch'));

  const mainQml = byPath.get('qml/Main.qml')!.content;
  assert.ok(mainQml.includes('import SonaRecorder'));
  assert.ok(mainQml.includes('syncThemeFromBackend'));
  assert.ok(mainQml.includes('recorderBackend.isAndroid'));
  assert.ok(mainQml.includes('Recent Recordings'));
  assert.ok(mainQml.includes('Start recording'));
  assert.ok(mainQml.includes('Live transcript'));
  assert.ok(mainQml.includes('onRecordingSaved'));
  assert.ok(mainQml.includes('whisperTranscriber.transcribeFile'));
  assert.ok(mainQml.includes('mobileActiveControls'));
  assert.ok(mainQml.includes('recentWave'));
  assert.ok(!mainQml.includes('canvasSize:'));
  assert.ok(mainQml.includes('openForSettings'));

  const recordingsQml = byPath.get('qml/RecordingsPage.qml')!.content;
  assert.ok(recordingsQml.includes('import SonaRecorder'));
  assert.ok(recordingsQml.includes('Recording Details'));
  assert.ok(recordingsQml.includes('Brief view'));
  assert.ok(recordingsQml.includes('Expanded view'));
  assert.ok(!recordingsQml.includes('canvasSize:'));
  assert.ok(recordingsQml.includes('MaterialTheme.activeCardSurface'));
  assert.ok(recordingsQml.includes('MaterialTheme.modelDisplayName'));

  const whisperModalQml = byPath.get('qml/WhisperModal.qml')!.content;
  assert.ok(whisperModalQml.includes('import SonaRecorder'));
  assert.ok(whisperModalQml.includes('100% Local · No Audio Cloud Upload'));
  assert.ok(whisperModalQml.includes('openForLiveMode'));
  assert.ok(whisperModalQml.includes('openForSettings'));
  assert.ok(whisperModalQml.includes('wrapMode: Text.Wrap'));
  assert.ok(!whisperModalQml.includes('elide: Text.ElideRight'));

  const sonaIconQml = byPath.get('qml/SonaIcon.qml')!.content;
  assert.ok(sonaIconQml.includes('import SonaRecorder'));
  assert.ok(sonaIconQml.includes('"captions"'));
  assert.ok(!sonaIconQml.includes('canvasSize:'));
  assert.ok(sonaIconQml.includes('onAvailableChanged'));

  const waveformQml = byPath.get('qml/WaveformView.qml')!.content;
  assert.ok(waveformQml.includes('import SonaRecorder'));
  assert.ok(!waveformQml.includes('canvasSize:'));
  assert.ok(waveformQml.includes('onAvailableChanged'));

  const mainCpp = byPath.get('src/main.cpp')!.content;
  assert.ok(mainCpp.includes('QFont::PreferAntialias'));

  const backendCpp = byPath.get('src/AudioRecorderBackend.cpp')!.content;
  assert.ok(backendCpp.includes('bool AudioRecorderBackend::isAndroid() const'));
  assert.ok(backendCpp.includes('void AudioRecorderBackend::refreshSystemTheme()'));
  assert.ok(backendCpp.includes('#if QT_CONFIG(permissions)'));
  assert.ok(backendCpp.includes('cyclePlaybackRate'));
  assert.ok(backendCpp.includes('QAudioSource'));
  assert.ok(backendCpp.includes('feedLivePcm'));
  assert.ok(backendCpp.includes('#include <cstring>'));

  const whisperCpp = byPath.get('src/WhisperTranscriber.cpp')!.content;
  assert.ok(whisperCpp.includes('whisper_full(ctx'));
  assert.ok(whisperCpp.includes('mergeLiveWindowText'));
  assert.ok(whisperCpp.includes('saveDraftTranscript'));

  const manifest = byPath.get('android/AndroidManifest.xml')!.content;
  assert.ok(manifest.includes('android.permission.RECORD_AUDIO'));
  assert.ok(manifest.includes('android.permission.INTERNET'));
  assert.ok(manifest.includes('FOREGROUND_SERVICE_MICROPHONE'));
  assert.ok(manifest.includes('android:icon="@mipmap/ic_launcher"'));
  assert.ok(manifest.includes('android:roundIcon="@mipmap/ic_launcher_round"'));
  assert.ok(manifest.includes('-- %%INSERT_APP_LIB_NAME%% --'));
  assert.ok(!manifest.includes('package="org.sona.recorder"'));

  assert.ok(byPath.has('android/res/mipmap-anydpi-v26/ic_launcher.xml'));
  assert.ok(byPath.has('android/res/mipmap-anydpi-v26/ic_launcher_round.xml'));
  assert.ok(byPath.has('android/res/drawable/ic_launcher_background.xml'));
  assert.ok(byPath.has('android/res/drawable/ic_launcher_foreground.xml'));
  assert.ok(byPath.has('android/res/drawable/ic_launcher_monochrome.xml'));
  assert.ok(byPath.has('packaging/sona-recorder.svg'));
  assert.ok(byPath.get('packaging/org.sona.recorder.desktop')!.content.includes('Icon=sona-recorder'));

  const debianControl = byPath.get('debian/control')!.content;
  assert.ok(debianControl.includes('qt6-multimedia-dev'));
  assert.ok(debianControl.includes('qml6-module-qtquick-controls'));

  assert.ok(byPath.has('LICENSE'));
  assert.ok(byPath.get('LICENSE')!.content.includes('GPL-3.0-or-later'));
  assert.ok(byPath.has('src/WhisperTranscriber.h'));
  assert.ok(byPath.has('src/WhisperTranscriber.cpp'));
  assert.ok(byPath.has('scripts/build-debian.sh'));
  assert.ok(byPath.has('scripts/build-android.sh'));
  assert.ok(!byPath.has('android/gradle.properties'));

  const cmake = byPath.get('CMakeLists.txt')!.content;
  assert.ok(cmake.includes('LANGUAGES C CXX'));
  assert.ok(cmake.includes('QT_QML_SINGLETON_TYPE TRUE'));
  assert.ok(cmake.includes('qml/SonaIcon.qml'));
  assert.ok(cmake.includes('qml/WhisperModal.qml'));
  assert.ok(cmake.includes('QT_ANDROID_PACKAGE_NAME "org.sona.recorder"'));
  assert.ok(cmake.includes('packaging/sona-recorder.svg'));
  assert.ok(cmake.includes('BUILD_SHARED_LIBS OFF'));
  assert.ok(cmake.includes('SONA_ENABLE_WHISPER'));
});

test('real Whisper helpers resample to 16 kHz mono, aggregate download progress, and parse timestamped chunks', () => {
  assert.equal(WHISPER_MODELS.tiny.hfModelId, 'onnx-community/whisper-tiny');
  assert.equal(WHISPER_MODELS.base.fileName, 'ggml-base.bin');

  // Stereo 48 kHz -> 16 kHz mono (exact 3:1 downsample)
  const left = new Float32Array(480).fill(0.4);
  const right = new Float32Array(480).fill(0.8);
  const resampled = resampleTo16kMono([left, right], 48000, 16000);
  assert.equal(resampled.length, 160);
  assert.ok(Math.abs(resampled[0] - 0.6) < 1e-4);

  // Aggregate multi-file download progress
  const agg = computeAggregateDownloadProgress({
    'onnx/encoder_model_quantized.onnx': { loaded: 20_000_000, total: 40_000_000 },
    'onnx/decoder_model_merged_quantized.onnx': { loaded: 10_000_000, total: 20_000_000 },
  });
  assert.equal(agg.percent, 50);
  assert.equal(agg.loadedBytes, 30_000_000);
  assert.equal(agg.totalBytes, 60_000_000);

  // Parse real Transformers.js timestamped output and verify transcript search
  const items = createSeedRecordings();
  const transcript = parseWhisperOutputToTranscript(
    {
      text: ' Hello from local Whisper. Checking audio headroom.',
      chunks: [
        { timestamp: [0, 2.4], text: ' Hello from local Whisper.' },
        { timestamp: [2.4, null], text: ' Checking audio headroom.' },
      ],
    },
    'tiny',
    6400,
    840
  );
  assert.equal(transcript.modelId, 'tiny');
  assert.equal(transcript.segments.length, 2);
  assert.equal(transcript.segments[0].startMs, 0);
  assert.equal(transcript.segments[0].endMs, 2400);
  assert.equal(transcript.segments[1].endMs, 6400);
  assert.ok(transcript.text.includes('local Whisper'));

  const withTranscript = [{ ...items[0], transcript }, items[1]];
  const found = filterAndSortRecordings(withTranscript, 'headroom', 'all', 'newest');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, items[0].id);

  // Empty speech output produces honest message
  const emptyTranscript = parseWhisperOutputToTranscript({ text: '   ', chunks: [] }, 'tiny', 2000, 200);
  assert.equal(emptyTranscript.segments[0].text, '[No speech detected in audio]');
});

test('live transcript helpers clean artifacts, merge overlapping windows, slice PCM, and build drafts', () => {
  assert.equal(cleanLiveWhisperText('  [BLANK_AUDIO]  Hello world (music)   '), 'Hello world');
  assert.equal(cleanLiveWhisperText('[Silence] (applause)'), '');

  // Overlapping suffix/prefix merge across case and punctuation
  assert.equal(
    mergeLiveTranscriptWindow('Testing live microphone feed,', 'microphone feed during recording.'),
    'Testing live microphone feed, during recording.'
  );

  // Full prefix expansion updates cleanly without duplication
  assert.equal(
    mergeLiveTranscriptWindow('Testing live', 'Testing live audio capture now.'),
    'Testing live audio capture now.'
  );

  // Already-contained trailing repeat stays idempotent
  assert.equal(
    mergeLiveTranscriptWindow('Hello from local Whisper.', 'local Whisper'),
    'Hello from local Whisper.'
  );

  // Non-overlapping continuation appends with single space
  assert.equal(
    mergeLiveTranscriptWindow('First sentence.', 'Second sentence.'),
    'First sentence. Second sentence.'
  );

  // Sliding PCM window extracts trailing duration without mutating chunks
  const c1 = new Float32Array(1000).fill(0.0);
  const c2 = new Float32Array(1000).fill(0.5);
  const win = extractRecentPcmWindow([c1, c2], 1000, 1.0);
  assert.equal(win.totalSamples, 2000);
  assert.equal(win.samples.length, 1000);
  assert.ok(Math.abs(win.samples[0] - 0.5) < 1e-5);
  assert.ok(win.rmsDb > -10);

  // Build live draft transcript flagged for post-recording refinement
  const draft = buildLiveDraftTranscript('Draft words captured live', 'tiny', 4200);
  assert.ok(draft);
  assert.equal(draft.isLiveDraft, true);
  assert.equal(draft.modelId, 'tiny');
  assert.equal(draft.segments[0].endMs, 4200);
  assert.equal(buildLiveDraftTranscript('   [BLANK_AUDIO]  ', 'tiny', 4200), undefined);
});

test('PKZIP builder creates a valid ZIP archive with accurate CRC32 and entry count', () => {
  const helloBytes = new TextEncoder().encode('123456789');
  assert.equal(computeCrc32(helloBytes), 0xcbf43926);

  const files = generateQtProjectFiles({
    seedId: 'teal',
    isDarkDefault: false,
    defaultFormat: 'wav',
    sampleRate: 44100,
  });
  const zip = buildZipArchive(files.map((f) => ({ path: `sona-recorder/${f.path}`, content: f.content })));
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  // Local file header magic PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // End of central directory signature PK\x05\x06 at tail - 22
  const eocdOffset = zip.byteLength - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 10, true), files.length);
});

test('microphone capture helpers select supported MIME types, detect non-silent PCM, and classify errors', () => {
  assert.equal(
    selectSupportedRecorderMimeType(
      (mime) => mime === 'audio/webm;codecs=opus' || mime === 'audio/webm',
      'opus'
    ),
    'audio/webm;codecs=opus'
  );
  assert.equal(
    selectSupportedRecorderMimeType((mime) => mime === 'audio/mp4', 'm4a'),
    'audio/mp4'
  );
  assert.equal(selectSupportedRecorderMimeType(() => false, 'wav'), undefined);

  assert.equal(extensionFromMimeType('audio/wav'), 'wav');
  assert.equal(extensionFromMimeType('audio/ogg;codecs=opus'), 'ogg');
  assert.equal(extensionFromMimeType('audio/mp4;codecs=mp4a.40.2'), 'm4a');
  assert.equal(extensionFromMimeType('audio/webm;codecs=opus'), 'webm');

  assert.equal(hasNonSilentPcm([new Float32Array(64)]), false);
  const activeChunk = new Float32Array(64);
  activeChunk[12] = 0.04;
  assert.equal(hasNonSilentPcm([new Float32Array(64), activeChunk]), true);

  assert.match(classifyMicrophoneError({ name: 'NotAllowedError' }, false), /HTTPS/i);
  assert.match(classifyMicrophoneError({ name: 'NotAllowedError' }, true), /permission was blocked/i);
  assert.match(classifyMicrophoneError({ name: 'NotFoundError' }, true), /No microphone was detected/i);
  assert.match(classifyMicrophoneError({ name: 'NotReadableError' }, true), /busy or unavailable/i);
  assert.match(
    classifyMicrophoneError({ name: 'UnsupportedMediaDevices' }, true),
    /does not expose microphone/i
  );
});

