# Configure Build and Compile Firmware

[Configure Build](command:imde.configure)
[Compile Firmware](command:imde.build)
[Full Clean & Compile Firmware](command:imde.fullCleanBuild)

- **Configure Build**: Creates or updates the CMake build configuration in the `build/` directory.
- **Compile Firmware**: Performs an incremental compile using the current `.config`.
- **Full Clean & Compile Firmware**: Removes the entire build directory, then configures and compiles again.

The compilation runs in the `IMDE` integrated terminal. Compiler errors are also shown in the **Problems** panel.

Progress notifications in the bottom-right corner support cancellation. To stop a running build, click the close button on the notification.
