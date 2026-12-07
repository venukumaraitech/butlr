set(BUTLR_REPO_ROOT "${CMAKE_CURRENT_LIST_DIR}/../../../../..")
set(BUTLR_GHOSTTY_JNILIBS "${BUTLR_REPO_ROOT}/apps/mobile/modules/butlr-terminal/android/src/main/jniLibs")

add_library(butlr-ghostty-vt SHARED IMPORTED)
set_target_properties(
  butlr-ghostty-vt
  PROPERTIES IMPORTED_LOCATION "${BUTLR_GHOSTTY_JNILIBS}/${ANDROID_ABI}/libghostty-vt.so"
)

target_include_directories(
  T3Terminal
  PRIVATE "${BUTLR_REPO_ROOT}/native/libghostty-vt/include"
)

target_link_libraries(T3Terminal butlr-ghostty-vt log)

# T3Terminal is linked into NitroUIRuntime as a STATIC archive without --whole-archive,
# so lld drops T3TerminalJni.cpp.o because its Java_* JNI exports are only resolved via dlsym.
target_sources(
  NitroUIRuntime
  PRIVATE "${CMAKE_CURRENT_LIST_DIR}/src/main/cpp/T3TerminalJni.cpp"
)
target_include_directories(
  NitroUIRuntime
  PRIVATE "${BUTLR_REPO_ROOT}/native/libghostty-vt/include"
)
target_link_libraries(NitroUIRuntime PRIVATE butlr-ghostty-vt log)
