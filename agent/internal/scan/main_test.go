package scan

import (
	"fmt"
	"os"
	"testing"
)

// TestMain keeps every scan test out of the real ~/.usejunction. Scanners save
// their cache and the shared scan snapshot as a side effect, so a test that
// forgets configtest.WithIsolatedHome would otherwise overwrite the installed
// agent's state (#205). Tests that set USEJUNCTION_HOME themselves still win.
func TestMain(m *testing.M) {
	home, err := os.MkdirTemp("", "usejunction-scan-test-")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	os.Setenv("USEJUNCTION_HOME", home)
	os.Setenv("USEJUNCTION_PROFILE", "")
	code := m.Run()
	os.RemoveAll(home)
	os.Exit(code)
}
