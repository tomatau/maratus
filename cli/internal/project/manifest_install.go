package project

import "maratus/cli/internal/debug"

// A copy left by an earlier add may be stale, and npm may prune it.
func InstallConsumerManifest(proj Project) error {
	if proj.IsMaratusRepo {
		return nil
	}

	debug.Logf("installing latest manifest at %s", proj.RegistryManifestPath)
	return InstallPackages(
		proj.RootDir,
		proj.PackageManager,
		[]string{manifestScopeDirName + "/" + manifestPackageDirName + "@latest"},
	)
}
