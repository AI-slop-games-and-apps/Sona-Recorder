#include "RecordingModel.h"

#include <QDir>
#include <QFileInfoList>

RecordingModel::RecordingModel(QObject *parent)
    : QAbstractListModel(parent)
{
}

int RecordingModel::rowCount(const QModelIndex &parent) const
{
    return parent.isValid() ? 0 : m_entries.size();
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
    case ModifiedTextRole: return entry.modifiedAt.toString(QStringLiteral("MMM d, HH:mm"));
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
        { ModifiedTextRole, "modifiedText" }
    };
}

void RecordingModel::scanDirectory(const QString &directoryPath)
{
    QDir dir(directoryPath);
    const QStringList filters {
        QStringLiteral("*.wav"),
        QStringLiteral("*.ogg"),
        QStringLiteral("*.m4a")
    };
    const QFileInfoList files = dir.entryInfoList(filters, QDir::Files, QDir::Time);

    beginResetModel();
    m_entries.clear();
    m_entries.reserve(files.size());
    for (const QFileInfo &fi : files) {
        RecordingEntry item;
        item.filePath = fi.absoluteFilePath();
        item.title = fi.completeBaseName();
        item.formatLabel = fi.suffix().toUpper();
        item.sizeBytes = fi.size();
        item.modifiedAt = fi.lastModified();
        m_entries.append(item);
    }
    endResetModel();
    emit countChanged();
}
