#pragma once

#include <QAbstractListModel>
#include <QDateTime>
#include <QSet>
#include <QVariantList>
#include <QVariantMap>
#include <QVector>

struct RecordingEntry {
    QString filePath;
    QString title;
    QString formatLabel;
    qint64 sizeBytes = 0;
    qint64 durationMs = 0;
    int sampleRate = 48000;
    QDateTime modifiedAt;
    bool starred = false;
    QVariantList peaks;
};

class RecordingModel : public QAbstractListModel
{
    Q_OBJECT
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)
    Q_PROPERTY(int totalCount READ totalCount NOTIFY statsChanged)
    Q_PROPERTY(qint64 totalDurationMs READ totalDurationMs NOTIFY statsChanged)
    Q_PROPERTY(qint64 totalSizeBytes READ totalSizeBytes NOTIFY statsChanged)
    Q_PROPERTY(QString searchQuery READ searchQuery WRITE setSearchQuery NOTIFY filterChanged)
    Q_PROPERTY(QString filterMode READ filterMode WRITE setFilterMode NOTIFY filterChanged)
    Q_PROPERTY(QString sortMode READ sortMode WRITE setSortMode NOTIFY filterChanged)

public:
    enum Roles {
        FilePathRole = Qt::UserRole + 1,
        TitleRole,
        FormatRole,
        SizeBytesRole,
        DurationMsRole,
        SampleRateRole,
        ModifiedTextRole,
        StarredRole,
        PeaksRole
    };

    explicit RecordingModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex &parent = QModelIndex()) const override;
    QVariant data(const QModelIndex &index, int role = Qt::DisplayRole) const override;
    QHash<int, QByteArray> roleNames() const override;

    int totalCount() const { return static_cast<int>(m_allEntries.size()); }
    qint64 totalDurationMs() const { return m_totalDurationMs; }
    qint64 totalSizeBytes() const { return m_totalSizeBytes; }
    QString searchQuery() const { return m_searchQuery; }
    QString filterMode() const { return m_filterMode; }
    QString sortMode() const { return m_sortMode; }

    void setSearchQuery(const QString &query);
    void setFilterMode(const QString &mode);
    void setSortMode(const QString &mode);

    Q_INVOKABLE void scanDirectory(const QString &directoryPath);
    Q_INVOKABLE void toggleStar(const QString &filePath);
    Q_INVOKABLE QVariantMap entryByPath(const QString &filePath) const;

signals:
    void countChanged();
    void statsChanged();
    void filterChanged();

private:
    void rebuildFilteredEntries();
    void loadStarredState();
    void saveStarredState() const;
    static void analyzeAudioFile(RecordingEntry &entry);

    QString m_lastDir;
    QVector<RecordingEntry> m_allEntries;
    QVector<RecordingEntry> m_entries;
    QSet<QString> m_starredPaths;
    QString m_searchQuery;
    QString m_filterMode = QStringLiteral("all");
    QString m_sortMode = QStringLiteral("newest");
    qint64 m_totalDurationMs = 0;
    qint64 m_totalSizeBytes = 0;
};
