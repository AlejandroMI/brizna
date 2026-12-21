package es.brizna.campo;
import java.nio.file.*;
import org.json.*;

// Test the Android payload builder on the JVM against the WebView fixture.
public class RouterChatTest {
    static void check(boolean ok){if(!ok)throw new AssertionError();}
    static void rejected(JSONObject input) throws Exception {
        try{RouterChat.body(input.toString());throw new AssertionError();}
        catch(JSONException expected){}
    }
    public static void main(String[] args) throws Exception {
        String packet=Files.readString(Path.of(args[0]));
        JSONObject body=new JSONObject(RouterChat.body(packet));
        check(body.getString("model").equals(RouterChat.MODEL));
        check(body.getJSONObject("provider").getBoolean("zdr"));
        check(body.getJSONArray("tools").length()==3);
        JSONArray messages=body.getJSONArray("messages");
        check(messages.getJSONObject(0).getString("role").equals("system"));
        JSONArray content=messages.getJSONObject(messages.length()-1).getJSONArray("content");
        check(content.length()==4);
        check(content.getJSONObject(3).getJSONObject("image_url").getString("url").startsWith("data:image/jpeg;base64,/9j/"));
        JSONObject invalid=new JSONObject(packet);
        invalid.getJSONArray("messages").getJSONObject(0).put("role","system");
        rejected(invalid);
        invalid=new JSONObject(packet);
        invalid.getJSONArray("tools").getJSONObject(0).getJSONObject("function").put("name","arbitrary");
        rejected(invalid);
        invalid=new JSONObject(packet);
        invalid.getJSONArray("messages").getJSONObject(0).put("content",new JSONArray().put(new JSONObject()
            .put("type","image_url").put("image_url",new JSONObject().put("url","https://example.com/photo"))));
        rejected(invalid);
        JSONObject message=messages.getJSONObject(2);
        JSONObject choice=new JSONObject().put("finish_reason","tool_calls").put("message",message);
        JSONObject response=new JSONObject().put("choices",new JSONArray().put(choice));
        JSONObject out=new JSONObject(RouterChat.answer(response,"fake-key"));
        check(out.has("tool_calls")&&out.has("reasoning_details"));
        choice.put("finish_reason","stop").put("message",new JSONObject().put("content","Dos ranas."));
        check(new JSONObject(RouterChat.answer(response,"fake-key")).getString("content").equals("Dos ranas."));
        check(RouterChat.answer(response,"ranas").isEmpty());
        choice.put("finish_reason","length");
        check(RouterChat.answer(response,"fake-key").isEmpty());
        System.out.println("OK · Java multimodal contract, bounded tool requests, history, signatures and invalid payloads");
    }
}
