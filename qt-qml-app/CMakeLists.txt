cmake_minimum_required(VERSION 3.21)

project(sona-recorder VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Quick
    QuickControls2
    Multimedia
    Network
)

option(SONA_ENABLE_WHISPER "Enable on-device whisper.cpp speech-to-text" ON)

qt_standard_project_setup(REQUIRES 6.5)

qt_add_executable(sona-recorder
    src/main.cpp
    src/AudioRecorderBackend.h
    src/AudioRecorderBackend.cpp
    src/RecordingModel.h
    src/RecordingModel.cpp
    src/WhisperTranscriber.h
    src/WhisperTranscriber.cpp
)

set_source_files_properties(qml/Main.qml PROPERTIES
    QT_RESOURCE_ALIAS Main.qml
)
set_source_files_properties(qml/MaterialTheme.qml PROPERTIES
    QT_QML_SINGLETON_TYPE TRUE
    QT_RESOURCE_ALIAS MaterialTheme.qml
)
set_source_files_properties(qml/SonaIcon.qml PROPERTIES
    QT_RESOURCE_ALIAS SonaIcon.qml
)
set_source_files_properties(qml/WaveformView.qml PROPERTIES
    QT_RESOURCE_ALIAS WaveformView.qml
)
set_source_files_properties(qml/RecordingsPage.qml PROPERTIES
    QT_RESOURCE_ALIAS RecordingsPage.qml
)
set_source_files_properties(qml/SettingsSheet.qml PROPERTIES
    QT_RESOURCE_ALIAS SettingsSheet.qml
)
set_source_files_properties(qml/WhisperModal.qml PROPERTIES
    QT_RESOURCE_ALIAS WhisperModal.qml
)

qt_add_qml_module(sona-recorder
    URI SonaRecorder
    VERSION 1.0
    QML_FILES
        qml/Main.qml
        qml/MaterialTheme.qml
        qml/SonaIcon.qml
        qml/WaveformView.qml
        qml/RecordingsPage.qml
        qml/SettingsSheet.qml
        qml/WhisperModal.qml
    RESOURCES
        qtquickcontrols2.conf
)

target_link_libraries(sona-recorder PRIVATE
    Qt6::Core
    Qt6::Gui
    Qt6::Quick
    Qt6::QuickControls2
    Qt6::Multimedia
    Qt6::Network
)

if(SONA_ENABLE_WHISPER AND NOT (ANDROID AND CMAKE_ANDROID_ARCH_ABI STREQUAL "armeabi-v7a"))
    include(FetchContent)
    set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
    set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
    set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
    set(GGML_CCACHE OFF CACHE BOOL "" FORCE)
    set(GGML_LLAMAFILE OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)
    FetchContent_Declare(
        whispercpp
        GIT_REPOSITORY https://github.com/ggml-org/whisper.cpp.git
        GIT_TAG v1.7.4
        GIT_SHALLOW TRUE
    )
    FetchContent_MakeAvailable(whispercpp)
    target_link_libraries(sona-recorder PRIVATE whisper)
    target_compile_definitions(sona-recorder PRIVATE SONA_HAS_WHISPER=1)
endif()

if(ANDROID)
    set_target_properties(sona-recorder PROPERTIES
        QT_ANDROID_PACKAGE_SOURCE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/android"
        QT_ANDROID_PACKAGE_NAME "org.sona.recorder"
        QT_ANDROID_VERSION_NAME "1.0.0"
        QT_ANDROID_VERSION_CODE 1
        QT_ANDROID_MIN_SDK_VERSION 26
        QT_ANDROID_TARGET_SDK_VERSION 35
    )
elseif(UNIX AND NOT APPLE)
    include(GNUInstallDirs)
    install(TARGETS sona-recorder
        RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR}
    )
    install(FILES packaging/org.sona.recorder.desktop
        DESTINATION ${CMAKE_INSTALL_DATADIR}/applications
    )
    install(FILES packaging/sona-recorder.svg
        DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps
    )
endif()
