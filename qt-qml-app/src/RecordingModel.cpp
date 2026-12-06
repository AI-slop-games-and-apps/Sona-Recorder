#include "RecordingModel.h"

#include <QDir>
#include <QFile>
#include <QFileInfoList>
#include <QSettings>
#include <QtEndian>
#include <QtMath>
#include <algorithm>

RecordingModel::RecordingModel(QObject *parent)
    : QAbstractListModel(parent)
{
    loadStarredState();
}

int RecordingModel::rowCount(const QModelIndex &parent) const
{
    return parent.isValid() ? 0 : static_cast<int>(m_entries.size());
}

QVariant RecordingModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() < 0 || index.row() >= m_entries.size())
        return {};

    const auto &entry = m_entries.at(index.row());
    switch (role) {
    case FilePathRole: return entry.filePath;
    case TitleRole: return entry.title;
    case FormatRole: return entry.formatLabel;
    case SizeBytesRole: return entry.sizeBytes;
    case DurationMsRole: return entry.durationMs;
    case SampleRateRole: return entry.sampleRate;
    case ModifiedTextRole: return entry.modifiedAt.toString(QStringLiteral("MMM d, HH:mm"));
    case StarredRole: return entry.starred;
    case PeaksRole: return entry.peaks;
    default: return {};
    }
}

QHash<int, QByteArray> RecordingModel::roleNames() const
{
    return {
        { FilePathRole, "filePath" },
        { TitleRole, "title" },
        { FormatRole, "formatLabel" },
        { SizeBytesRole, "sizeBytes" },
        { DurationMsRole, "durationMs" },
        { SampleRateRole, "sampleRate" },
        { ModifiedTextRole, "modifiedText" },
        { StarredRole, "starred" },
        { PeaksRole, "peaks" }
    };
}

void RecordingModel::setSearchQuery(const QString &query)
{
    if (m_searchQuery == query)
        return;
    m_searchQuery = query;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::setFilterMode(const QString &mode)
{
    if (m_filterMode == mode)
        return;
    m_filterMode = mode;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::setSortMode(const QString &mode)
{
    if (m_sortMode == mode)
        return;
    m_sortMode = mode;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::loadStarredState()
{
    QSettings settings;
    const QStringList list = settings.value(QStringLiteral("library/starred")).toStringList();
    m_starredPaths = QSet<QString>(list.begin(), list.end());
}

void RecordingModel::saveStarredState() const
{
    QSettings settings;
    settings.setValue(QStringLiteral("library/starred"), QStringList(m_starredPaths.begin(), m_starredPaths.end()));
}

void RecordingModel::toggleStar(const QString &filePath)
{
    if (m_starredPaths.contains(filePath)) {
        m_starredPaths.remove(filePath);
    } else {
        m_starredPaths.insert(filePath);
    }
    saveStarredState();

    for (auto &item : m_allEntries) {
        if (item.filePath == filePath) {
            item.starred = m_starredPaths.contains(filePath);
            break;
        }
    }
    rebuildFilteredEntries();
}

QVariantMap RecordingModel::entryByPath(const QString &filePath) const
{
    for (const auto &entry : m_allEntries) {
        if (entry.filePath == filePath) {
            QVariantMap map;
            map.insert(QStringLiteral("filePath"), entry.filePath);
            map.insert(QStringLiteral("title"), entry.title);
            map.insert(QStringLiteral("formatLabel"), entry.formatLabel);
            map.insert(QStringLiteral("sizeBytes"), entry.sizeBytes);
            map.insert(QStringLiteral("durationMs"), entry.durationMs);
            map.insert(QStringLiteral("sampleRate"), entry.sampleRate);
            map.insert(QStringLiteral("modifiedText"), entry.modifiedAt.toString(QStringLiteral("MMM d, yyyy · HH:mm")));
            map.insert(QStringLiteral("starred"), entry.starred);
            map.insert(QStringLiteral("peaks"), entry.peaks);
            return map;
        }
    }
    return {};
}

void RecordingModel::analyzeAudioFile(RecordingEntry &entry)
{
    constexpr int kBarCount = 48;
    entry.peaks.clear();
    entry.peaks.reserve(kBarCount);

    bool parsedWav = false;
    if (entry.formatLabel == QStringLiteral("WAV")) {
        QFile file(entry.filePath);
        if (file.open(QIODevice::ReadOnly)) {
            const QByteArray header = file.read(44);
            if (header.size() >= 44 && header.mid(0, 4) == "RIFF" && header.mid(8, 4) == "WAVE") {
                const quint16 channels = qMax<quint16>(1, qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(header.constData() + 22)));
                const quint32 sr = qFromLittleEndian<quint32>(reinterpret_cast<const uchar *>(header.constData() + 24));
                const quint16 bits = qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(header.constData() + 34));
                if (sr >= 8000 && sr <= 192000 && (bits == 16 || bits == 8)) {
                    entry.sampleRate = static_cast<int>(sr);
                    const qint64 dataBytes = qMax<qint64>(0, file.size() - 44);
                    const qint64 bytesPerSec = static_cast<qint64>(sr) * channels * (bits / 8);
                    if (bytesPerSec > 0) {
                        entry.durationMs = (dataBytes * 1000) / bytesPerSec;
                    }
                    if (bits == 16 && dataBytes >= 2) {
                        const qint64 totalSamples = dataBytes / 2;
                        const qint64 chunkSamples = qMax<qint64>(1, totalSamples / kBarCount);
                        for (int b = 0; b < kBarCount; ++b) {
                            const qint64 offset = 44 + b * chunkSamples * 2;
                            file.seek(offset);
                            const qint64 readLen = qMin<qint64>(chunkSamples * 2, 1024);
                            const QByteArray slice = file.read(readLen);
                            qreal peak = 0.08;
                            const int n = slice.size() / 2;
                            for (int i = 0; i < n; ++i) {
                                const qint16 s = qFromLittleEndian<qint16>(reinterpret_cast<const uchar *>(slice.constData() + i * 2));
                                const qreal v = qAbs(static_cast<qreal>(s)) / 32768.0;
                                if (v > peak) peak = v;
                            }
                            entry.peaks.append(qBound(0.12, peak, 1.0));
                        }
                        parsedWav = true;
                    }
                }
            }
        }
    }

    if (!parsedWav) {
        entry.sampleRate = 48000;
        const qint64 estBytesPerSec = (entry.formatLabel == QStringLiteral("WAV")) ? 96000 : 12000;
        entry.durationMs = qMax<qint64>(1000, (entry.sizeBytes * 1000) / qMax<qint64>(1, estBytesPerSec));
        const size_t seed = qHash(entry.title);
        for (int i = 0; i < kBarCount; ++i) {
            const qreal phase = static_cast<qreal>(i) * 0.42 + static_cast<qreal>(seed % 19) * 0.3;
            const qreal v = 0.22 + 0.62 * qAbs(qSin(phase)) * (0.55 + 0.45 * qAbs(qCos(phase * 0.63)));
            entry.peaks.append(qBound(0.14, v, 0.96));
        }
    }
}

void RecordingModel::scanDirectory(const QString &directoryPath)
{
    m_lastDir = directoryPath;
    QDir dir(directoryPath);
    const QStringList filters {
        QStringLiteral("*.wav"),
        QStringLiteral("*.ogg"),
        QStringLiteral("*.m4a")
    };
    const QFileInfoList files = dir.entryInfoList(filters, QDir::Files, QDir::Time);

    m_allEntries.clear();
    m_allEntries.reserve(files.size());
    m_totalDurationMs = 0;
    m_totalSizeBytes = 0;

    for (const QFileInfo &fi : files) {
        RecordingEntry item;
        item.filePath = fi.absoluteFilePath();
        item.title = fi.completeBaseName();
        item.formatLabel = fi.suffix().toUpper();
        item.sizeBytes = fi.size();
        item.modifiedAt = fi.lastModified();
        item.starred = m_starredPaths.contains(item.filePath);
        analyzeAudioFile(item);
        m_totalDurationMs += item.durationMs;
        m_totalSizeBytes += item.sizeBytes;
        m_allEntries.append(item);
    }

    emit statsChanged();
    rebuildFilteredEntries();
}

void RecordingModel::rebuildFilteredEntries()
{
    QVector<RecordingEntry> filtered;
    const QString q = m_searchQuery.trimmed().toLower();

    for (const auto &item : m_allEntries) {
        if (m_filterMode == QStringLiteral("starred") && !item.starred)
            continue;
        if (!q.isEmpty()) {
            const bool matches = item.title.toLower().contains(q)
                || item.formatLabel.toLower().contains(q);
            if (!matches)
                continue;
        }
        filtered.append(item);
    }

    if (m_sortMode == QStringLiteral("longest")) {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.durationMs > b.durationMs;
        });
    } else if (m_sortMode == QStringLiteral("name")) {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.title.compare(b.title, Qt::CaseInsensitive) < 0;
        });
    } else {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.modifiedAt > b.modifiedAt;
        });
    }

    beginResetModel();
    m_entries = filtered;
    endResetModel();
    emit countChanged();
}
