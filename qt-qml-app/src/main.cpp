#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickStyle>

#include "AudioRecorderBackend.h"
#include "RecordingModel.h"
#include "WhisperTranscriber.h"

int main(int argc, char *argv[])
{
    QGuiApplication app(argc, argv);
    app.setOrganizationName(QStringLiteral("SonaAudio"));
    app.setOrganizationDomain(QStringLiteral("sona.org"));
    app.setApplicationName(QStringLiteral("Sona Recorder"));
    app.setApplicationVersion(QStringLiteral("1.0.0"));

    // Enforce Qt Quick Controls 2 Material 3 styling on Debian and Android
    QQuickStyle::setStyle(QStringLiteral("Material"));

    RecordingModel recordingModel;
    AudioRecorderBackend recorderBackend(&recordingModel);
    WhisperTranscriber whisperTranscriber;
    recorderBackend.setWhisperTranscriber(&whisperTranscriber);

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty(QStringLiteral("recorderBackend"), &recorderBackend);
    engine.rootContext()->setContextProperty(QStringLiteral("recordingModel"), &recordingModel);
    engine.rootContext()->setContextProperty(QStringLiteral("whisperTranscriber"), &whisperTranscriber);

    QObject::connect(
        &engine,
        &QQmlApplicationEngine::objectCreationFailed,
        &app,
        []() { QCoreApplication::exit(-1); },
        Qt::QueuedConnection
    );

    engine.loadFromModule(QStringLiteral("SonaRecorder"), QStringLiteral("Main"));

    return app.exec();
}
