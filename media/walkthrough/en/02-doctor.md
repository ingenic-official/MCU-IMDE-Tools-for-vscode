# Check Development Environment

The environment check will verify the basic environment between the current host and the SDK project:

- Python
- CMake
- Ninja
- Cross-compilation toolchain
- Menuconfig dependencies

[Run Environment Check](command:imde.doctor)

It is recommended to run it the first time. Since the environment check may need to download or configure tools, the first run will be slower than subsequent checks.

The check results will be displayed in the **IMDE → Environment** view.
