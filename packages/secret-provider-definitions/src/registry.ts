import { makeSecretProviderDefinitionRegistry } from "@butlr/secret-provider-core/shared/definition";
import * as OnePassword from "@butlr/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
