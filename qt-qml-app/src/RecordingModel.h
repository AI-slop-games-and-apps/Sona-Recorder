#pragma once

#include <QAbstractListModel>
#include <QDateTime>
#include <QVector>

struct RecordingEntry {
    QString filePath;
    QString title;
    QString formatLabel;
    qint64 sizeBytes = 0;
    QDateTime modifiedAt;
};

class RecordingModel : public QAbstractListModel
{
    Q_OBJECT
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)

public:
    enum Roles {
        FilePathRole = Qt::UserRole + 1,
        TitleRole,
        FormatRole,
        SizeBytesRole,
        ModifiedTextRole
    };

    explicit RecordingModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex &parent = QModelIndex()) const override;
    QVariant data(const QModelIndex &index, int role = Qt::DisplayRole) const override;
    QHash<int, QByteArray> roleNames() const override;

    Q_INVOKABLE void scanDirectory(const QString &directoryPath);

signals:
    void countChanged();

private:
    QVector<RecordingEntry> m_entries;
};
