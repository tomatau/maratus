package project

import (
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func TestInstallConsumerManifestReplacesInstalledManifestWithLatest(t *testing.T) {
	rootDir := t.TempDir()
	manifestPath := filepath.Join(rootDir, "node_modules", "@maratus", "manifest", "dist", "index.json")
	if err := os.MkdirAll(filepath.Dir(manifestPath), 0o755); err != nil {
		t.Fatalf("create manifest dir: %v", err)
	}
	if err := os.WriteFile(manifestPath, []byte("{}"), 0o644); err != nil {
		t.Fatalf("write installed manifest: %v", err)
	}
	proj := Project{
		RootDir:              rootDir,
		PackageManager:       PackageManagerNpm,
		RegistryManifestPath: manifestPath,
		IsMaratusRepo:        false,
	}

	var actualRootDir string
	var actualCommand []string
	restore := SetPackageInstallExecutorForTesting(
		func(rootDir string, commandArgs []string) error {
			actualRootDir = rootDir
			actualCommand = append([]string(nil), commandArgs...)
			return nil
		},
	)
	t.Cleanup(restore)

	if err := InstallConsumerManifest(proj); err != nil {
		t.Fatalf("InstallConsumerManifest returned error: %v", err)
	}

	if actualRootDir != rootDir {
		t.Fatalf("install rootDir = %q, want %q", actualRootDir, rootDir)
	}

	expectedCommand := []string{
		"npm",
		"install",
		"@maratus/manifest@latest",
	}
	if !reflect.DeepEqual(actualCommand, expectedCommand) {
		t.Fatalf("install command = %#v, want %#v", actualCommand, expectedCommand)
	}
}
