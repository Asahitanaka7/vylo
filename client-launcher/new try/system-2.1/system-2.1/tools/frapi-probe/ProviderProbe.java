import java.net.*;
import java.nio.file.*;
import java.util.*;

public class ProviderProbe {
    public static void main(String[] args) throws Exception {
        Path sodium = Paths.get(args[0]);
        List<URL> urls = new ArrayList<>();
        urls.add(sodium.toUri().toURL());
        for (int i = 1; i < args.length; i++) urls.add(Paths.get(args[i]).toUri().toURL());

        ClassLoader loader = new URLClassLoader(urls.toArray(new URL[0]), ProviderProbe.class.getClassLoader());
        Class<?> service = Class.forName("net.caffeinemc.mods.sodium.client.services.FRAPIProvider", false, loader);
        ServiceLoader<?> found = ServiceLoader.load(service, loader);

        int count = 0;
        for (Object provider : found) {
            count++;
            System.out.println("provider=" + provider.getClass().getName());
        }
        System.out.println("provider_count=" + count + " (expected 1)");
        if (count != 1) {
            System.err.println("FAIL: Fabric's FRAPI renderer lookup would fall back to the no-op provider");
            System.exit(1);
        }
        System.out.println("PASS: Fabric's FRAPI renderer lookup resolves");
    }
}
